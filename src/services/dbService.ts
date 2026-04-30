import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  addDoc,
  serverTimestamp,
  arrayUnion
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { receiptService } from './receiptService';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const dbService = {
  // Logging & Trust
  async hashData(data: any) {
    const msgBuffer = new TextEncoder().encode(JSON.stringify(data));
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  async logEvent(action: string, entityId: string, payload: any) {
    try {
      const payloadHash = await this.hashData(payload);
      
      // Fetch latest log to get prevHash
      const logsRef = collection(db, 'logs');
      const q = query(logsRef, orderBy('timestamp', 'desc'), limit(1));
      const lastLogSnap = await getDocs(q);
      
      let prevHash = "genesis_block_0";
      if (!lastLogSnap.empty) {
        prevHash = lastLogSnap.docs[0].data().hash || "genesis_block_0";
      }

      // Chain Hash: SHA256(prevHash + action + entityId + payloadHash)
      const chainInput = { prevHash, action, entityId, payloadHash };
      const currentHash = await this.hashData(chainInput);

      await addDoc(collection(db, 'logs'), {
        action,
        entityId,
        payloadHash,
        prevHash,
        hash: currentHash,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
       console.error("Logging failed:", error);
    }
  },

  // Profiles & Identity
  async getProfile(uid: string) {
    try {
      const docSnap = await getDoc(doc(db, 'profiles', uid));
      if (docSnap.exists()) return docSnap.data();
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'profiles');
    }
  },

  async createProfile(uid: string, initialData: any) {
    try {
      const proxyId = `cit.${Math.random().toString(36).substring(2, 6)}@gs`;
      const profile = {
        uid,
        proxyId,
        isVerified: false,
        reputationScore: 100,
        createdAt: serverTimestamp(),
        preferences: {
          defaultIdentity: 'pseudonymous'
        },
        ...initialData
      };
      
      await setDoc(doc(db, 'profiles', uid), profile);
      await this.logEvent('PROFILE_CREATED', uid, { proxyId, role: profile.role });
      return profile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'profiles');
    }
  },

  async submitFeedback(data: any) {
    try {
      const feedback = {
        ...data,
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'feedback'), feedback);
      await this.logEvent('FEEDBACK_SUBMITTED', data.userId || 'anonymous', { feedbackId: docRef.id });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'feedback');
    }
  },

  async updateProfileRole(uid: string, role: string) {
    try {
      await updateDoc(doc(db, 'profiles', uid), {
        role,
        updatedAt: serverTimestamp()
      });
      await this.logEvent('ROLE_UPDATED', uid, { role });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'profiles');
    }
  },

  async discloseIdentity(complaintId: string, profile: any) {
    try {
      await updateDoc(doc(db, 'complaints', complaintId), {
        isIdentityDisclosed: true,
        disclosedName: profile.realName || 'Citizen User',
        disclosedContact: profile.email || 'Contact via System'
      });
      await this.logEvent('IDENTITY_DISCLOSED', complaintId, { complaintId });
      return true;
    } catch (error) {
       handleFirestoreError(error, OperationType.UPDATE, 'complaints');
    }
  },

  // Complaints & Clustering Logic
  async submitComplaint(data: {
    userId: string;
    text: string;
    identityPreference: 'anonymous' | 'pseudonymous' | 'public';
    category: string;
    urgency: string;
    location: {
      district: string;
      village: string;
      lat?: number;
      lng?: number;
    };
    [key: string]: any;
  }) {
    try {
      const timestamp = Date.now().toString(36);
      const random = Math.random().toString(36).substring(2, 6);
      const complaintToken = `gs-${timestamp}-${random}@gramasetu`;

      // 1. Identify Potential Clustered Threads
      const existingThread = await this.findMatchingThread(data);
      
      const payload = {
        ...data,
        complaintToken,
        proxyId: data.proxyId || 'anonymous@gs',
        isIdentityDisclosed: false,
        status: existingThread ? 'verified' : 'submitted', // If it joins a thread, it effectively gets verified
        threadId: existingThread?.id || null,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'complaints'), payload);
      await this.logEvent('COMPLAINT_SUBMITTED', docRef.id, payload);

      // Generate Tamper-Proof Receipt
      await receiptService.addReceiptEntry(docRef.id, 'SUBMISSION', {
        complaintToken,
        category: data.category,
        location: data.location.village,
        summary: data.text.substring(0, 50),
        status: payload.status
      });

      // 2. Handle Thread Integration
      if (existingThread) {
        await this.joinThread(existingThread.id, {
          id: docRef.id,
          text: data.text,
          token: complaintToken
        });
      } else {
        await this.bootstrapThread(docRef.id, payload);
      }

      return { id: docRef.id, token: complaintToken };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'complaints');
    }
  },

  async findMatchingThread(data: any) {
    try {
      const threadsRef = collection(db, 'threads');
      const q = query(
        threadsRef, 
        where('location', '==', data.location.village),
        where('category', '==', data.category),
        where('status', '!=', 'resolved'),
        limit(10)
      );
      
      const snap = await getDocs(q);
      const newTokens = data.text.toLowerCase().split(/\W+/).filter((t: string) => t.length > 3);
      
      for (const d of snap.docs) {
        const thread = d.data();
        const threadTokens = (thread.title + ' ' + thread.summary).toLowerCase().split(/\W+/).filter((t: string) => t.length > 3);
        
        // Simple Intersection Logic
        const intersection = newTokens.filter(t => threadTokens.includes(t));
        const similarityScore = intersection.length / Math.max(newTokens.length, 1);
        
        if (similarityScore > 0.25) { // 25% keyword overlap threshold for clustered issues
          return { id: d.id, ...thread };
        }
      }
      return null;
    } catch (error) {
      console.warn("Clustering lookup failed:", error);
      return null;
    }
  },

  async bootstrapThread(complaintId: string, complaint: any) {
    try {
      const urgencyMap: Record<string, number> = { 'low': 20, 'medium': 50, 'high': 85 };
      const threadPayload = {
        title: `${complaint.category}: ${complaint.text.substring(0, 40)}...`,
        summary: complaint.text,
        category: complaint.category,
        location: complaint.location.village,
        district: complaint.location.district,
        urgencyScore: urgencyMap[complaint.urgency.toLowerCase()] || 40,
        confidenceScore: 30, // Initial confidence for single reporter
        memberCount: 1,
        supportCount: 0,
        evidenceCount: 1,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        reports: [{ id: complaintId, text: complaint.text, token: complaint.complaintToken }]
      };
      
      const docRef = await addDoc(collection(db, 'threads'), threadPayload);
      await this.logEvent('THREAD_BOOTSTRAPPED', docRef.id, threadPayload);
      
      // Update original complaint with new thread ID
      await updateDoc(doc(db, 'complaints', complaintId), { threadId: docRef.id });
    } catch (error) {
      console.error("Thread bootstrap failed:", error);
    }
  },

  async getThreads(filters: { status?: string, location?: string } = {}) {
    try {
      const threadsRef = collection(db, 'threads');
      let q = query(threadsRef, orderBy('updatedAt', 'desc'));

      if (filters.status && filters.status !== 'all') {
        q = query(q, where('status', '==', filters.status));
      }
      
      const snap = await getDocs(q);
      const threads = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Reactive Escalation Check
      await this.auditThreadsForEscalation(threads);
      
      return threads;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'threads');
    }
  },

  async auditThreadsForEscalation(threads: any[]) {
    const now = new Date();
    const activeThreads = threads.filter(t => t.status !== 'resolved' && !t.isEscalated);

    for (const thread of activeThreads) {
      const createdAt = thread.createdAt?.toDate ? thread.createdAt.toDate() : new Date(thread.createdAt);
      const ageHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
      
      let slaHours = 72;
      if (thread.urgencyScore >= 80) slaHours = 24;
      else if (thread.urgencyScore >= 50) slaHours = 48;

      if (ageHours > slaHours) {
        await this.escalateThread(thread.id, thread.escalationLevel || 0);
      }
    }
  },

  async escalateThread(threadId: string, currentLevel: number) {
    try {
      const nextLevel = currentLevel + 1;
      const status = 'escalated';
      
      await updateDoc(doc(db, 'threads', threadId), {
        isEscalated: true,
        escalationLevel: nextLevel,
        status: status,
        updatedAt: serverTimestamp()
      });

      await this.logEvent('THREAD_ESCALATED', threadId, { 
        threadId, 
        newLevel: nextLevel,
        reason: 'SLA_BREACH'
      });
    } catch (error) {
       console.error("Escalation failed for", threadId, error);
    }
  },

  async getAnalyticsSummary() {
    try {
      const threadsRef = collection(db, 'threads');
      const snap = await getDocs(threadsRef);
      const threads = snap.docs.map(doc => doc.data());

      // 1. Issue Heatmap (By Village)
      const locationMap: Record<string, number> = {};
      // 2. Top Recurring Categories
      const categoryMap: Record<string, number> = {};
      // 3. Status Breakdown
      const statusMap: Record<string, number> = { resolved: 0, active: 0, escalated: 0 };
      
      threads.forEach(t => {
        locationMap[t.location] = (locationMap[t.location] || 0) + 1;
        categoryMap[t.category] = (categoryMap[t.category] || 0) + 1;
        if (statusMap.hasOwnProperty(t.status)) {
          statusMap[t.status]++;
        } else {
          statusMap[t.status] = (statusMap[t.status] || 0) + 1;
        }
      });

      const heatmapData = Object.entries(locationMap).map(([name, value]) => ({ name, value }));
      const categoryData = Object.entries(categoryMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return {
        heatmapData,
        categoryData,
        statusBreakdown: statusMap,
        totalThreads: threads.length,
        resolvedRate: threads.length > 0 ? (statusMap.resolved / threads.length) * 100 : 0
      };
    } catch (error) {
      console.error("Analytics fetch failed", error);
      return null;
    }
  },

  async getComplaints(filters: {
    userId?: string;
    status?: string;
    threadId?: string;
    district?: string;
    village?: string;
  } = {}) {
    const path = 'complaints';
    try {
      let q = query(collection(db, path), orderBy('createdAt', 'desc'));
      if (filters.userId) q = query(q, where('userId', '==', filters.userId));
      if (filters.status) q = query(q, where('status', '==', filters.status));
      if (filters.threadId) q = query(q, where('threadId', '==', filters.threadId));
      if (filters.district) q = query(q, where('location.district', '==', filters.district));
      if (filters.village) q = query(q, where('location.village', '==', filters.village));
      
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async supportThread(threadId: string) {
    try {
      const threadDoc = doc(db, 'threads', threadId);
      const snap = await getDoc(threadDoc);
      if (!snap.exists()) return;

      const data = snap.data();
      const newSupportCount = (data.supportCount || 0) + 1;
      const currentMemberCount = data.memberCount || 1;
      const currentEvidenceCount = data.evidenceCount || 1;
      
      const supportWeight = Math.min(newSupportCount * 2, 40);
      const memberWeight = Math.min(currentMemberCount * 5, 40);
      const evidenceWeight = Math.min(currentEvidenceCount * 10, 20);
      const newScore = Math.floor(supportWeight + memberWeight + evidenceWeight);

      const updatePayload = {
        supportCount: newSupportCount,
        confidenceScore: Math.min(newScore, 100),
        updatedAt: serverTimestamp(),
      };

      await updateDoc(threadDoc, updatePayload);
      await this.logEvent('THREAD_SUPPORTED', threadId, { threadId, supportCount: newSupportCount });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `threads/${threadId}`);
    }
  },

  async joinThread(threadId: string, complaint?: { id: string, text: string, token: string }) {
    try {
      const threadDoc = doc(db, 'threads', threadId);
      const snap = await getDoc(threadDoc);
      if (!snap.exists()) return;

      const data = snap.data();
      const newMemberCount = (data.memberCount || 0) + 1;
      const currentSupportCount = data.supportCount || 0;
      const currentEvidenceCount = data.evidenceCount || 1;
      
      const supportWeight = Math.min(currentSupportCount * 2, 40);
      const memberWeight = Math.min(newMemberCount * 5, 40);
      const evidenceWeight = Math.min(currentEvidenceCount * 10, 20);
      const newScore = Math.floor(supportWeight + memberWeight + evidenceWeight);

      const updatePayload: any = {
        memberCount: newMemberCount,
        confidenceScore: Math.min(newScore, 100),
        updatedAt: serverTimestamp(),
      };

      if (complaint && Array.isArray(data.reports)) {
        updatePayload.reports = arrayUnion({
          id: complaint.id,
          text: complaint.text,
          token: complaint.token,
          source: 'System'
        });
      }

      await updateDoc(threadDoc, updatePayload);
      await this.logEvent('THREAD_JOINED', threadId, { threadId, memberCount: newMemberCount });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `threads/${threadId}`);
    }
  },

  async updateThread(threadId: string, data: any) {
    try {
      await updateDoc(doc(db, 'threads', threadId), {
        ...data,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `threads/${threadId}`);
    }
  },

  // Actions
  async recordAction(threadId: string, officerId: string, data: any) {
    try {
      const actionPayload = {
        threadId,
        officerId,
        ...data,
        timestamp: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'actions'), actionPayload);
      await this.logEvent('AUTHORITY_ACTION', docRef.id, actionPayload);
      
      // Chain the receipt entry for the complaint(s)
      await receiptService.addReceiptEntry(threadId, 'STATUS_UPDATE', {
        officerId,
        newStatus: data.statusUpdate,
        details: data.details
      });

      // Also update thread status
      await this.updateThread(threadId, { status: data.statusUpdate });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'actions');
    }
  },

  async getComplaintByToken(token: string) {
    try {
      const complaintsRef = collection(db, 'complaints');
      const q = query(complaintsRef, where('complaintToken', '==', token.trim()), limit(1));
      const snap = await getDocs(q);
      if (snap.empty) return null;
      return { id: snap.docs[0].id, ...snap.docs[0].data() };
    } catch (error) {
      console.error("Token lookup failed:", error);
      return null;
    }
  }
};

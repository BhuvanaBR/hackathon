import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 
  ? initializeApp({
      projectId: firebaseConfig.projectId
    }) 
  : getApp();

console.log(`[SERVER-DB] Initializing Firestore via firebase-admin. Project: ${firebaseConfig.projectId}, Database: ${firebaseConfig.firestoreDatabaseId}`);

export const adminDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const serverDbService = {
  async submitComplaint(data: any) {
    console.log(`[SERVER-DB] Attempting to submit complaint for ${data.phoneNumber || 'unknown'}`);
    try {
      const timestamp = Date.now().toString(36);
      const random = Math.random().toString(36).substring(2, 6);
      const complaintToken = `gs-${timestamp}-${random}@gramasetu`;

      const payload = {
        ...data,
        complaintToken,
        proxyId: data.proxyId || 'ivr-source@gs',
        isIdentityDisclosed: false,
        status: 'submitted', 
        threadId: null,
        createdAt: FieldValue.serverTimestamp(),
      };

      let docRef;
      try {
        docRef = await adminDb.collection('complaints').add(payload);
        console.log(`[SERVER-DB] Complaint doc created: ${docRef.id}`);
      } catch (err) {
        console.error("[SERVER-DB] Initial complaint creation failed:", err);
        throw err;
      }
      
      const village = data.location?.village || 'Unknown';
      const category = data.category || 'General';

      try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const existingThreads = await adminDb.collection('threads')
          .where('location', '==', village)
          .where('category', '==', category)
          .where('status', '==', 'active')
          .where('createdAt', '>=', Timestamp.fromDate(sevenDaysAgo))
          .limit(1)
          .get();

        let threadId;
        if (!existingThreads.empty) {
          const threadDoc = existingThreads.docs[0];
          threadId = threadDoc.id;
          
          await threadDoc.ref.update({
            memberCount: FieldValue.increment(1),
            updatedAt: FieldValue.serverTimestamp(),
            reports: FieldValue.arrayUnion({ 
              id: docRef.id, 
              text: data.text, 
              token: complaintToken, 
              source: data.source || 'IVR' 
            })
          });
          console.log(`[SERVER-DB] Clustered complaint into existing thread: ${threadId}`);
        } else {
          const threadRef = await adminDb.collection('threads').add({
            title: `${category}: ${data.summary?.substring(0, 50) || 'Voice Report'}`,
            summary: data.text,
            category: category,
            location: village,
            district: data.location?.district || 'Mysuru',
            urgencyScore: data.urgency === 'High' ? 85 : 50,
            confidenceScore: 40,
            memberCount: 1,
            supportCount: 0,
            evidenceCount: data.audioUrl ? 1 : 0,
            status: 'active',
            source: data.source || 'IVR',
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
            reports: [{ id: docRef.id, text: data.text, token: complaintToken, source: data.source || 'IVR' }]
          });
          threadId = threadRef.id;
          console.log(`[SERVER-DB] Created new cluster/thread: ${threadId}`);
        }

        await docRef.update({ threadId });
        return { id: docRef.id, token: complaintToken, threadId };
      } catch (err) {
        console.error("[SERVER-DB] Clustering logic failed (complaint was saved):", err);
        return { id: docRef.id, token: complaintToken };
      }
    } catch (error) {
      console.error("[SERVER-DB] Server-side submission failed:", error);
      throw error;
    }
  }
};

import { 
  collection, 
  query, 
  where, 
  orderBy, 
  getDocs, 
  addDoc, 
  serverTimestamp,
  doc,
  getDoc,
  limit
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import CryptoJS from 'crypto-js';

export interface AuditEntry {
  id?: string;
  complaintId: string;
  action: string;
  payload: any;
  timestamp: any;
  prevHash: string;
  hash: string;
}

export const receiptService = {
  /**
   * Generates a tamper-proof hash for a record
   */
  computeHash(data: any, prevHash: string): string {
    const dataString = JSON.stringify(data);
    const input = `${prevHash}|${dataString}`;
    return CryptoJS.SHA256(input).toString();
  },

  /**
   * Fetches the full audit chain for a specific complaint
   */
  async getAuditEntries(complaintId: string): Promise<AuditEntry[]> {
    try {
      const logsRef = collection(db, 'logs');
      const q = query(
        logsRef, 
        where('entityId', 'in', [complaintId, `thread-${complaintId}`]), // Simple mapping
        orderBy('timestamp', 'asc')
      );
      
      const snap = await getDocs(q);
      // We also look for the complaint-specific receipt logs
      const receiptRef = collection(db, 'receipts');
      const rq = query(receiptRef, where('complaintId', '==', complaintId), orderBy('timestamp', 'asc'));
      const rSnap = await getDocs(rq);

      const entries: AuditEntry[] = rSnap.docs.map(d => ({
        id: d.id,
        ...d.data() as any
      }));

      return entries;
    } catch (error) {
      console.error("Failed to fetch audit entries:", error);
      return [];
    }
  },

  /**
   * Verifies the integrity of a receipt chain
   */
  async verifyChain(entries: AuditEntry[]): Promise<{ 
    isValid: boolean; 
    tamperedIndex: number | null;
    details: string;
  }> {
    if (entries.length === 0) return { isValid: true, tamperedIndex: null, details: "No records to verify." };

    for (let i = 0; i < entries.length; i++) {
      const entry: any = entries[i];
      const prevHash = i === 0 ? "GENESIS_RECEPT" : entries[i - 1].hash;

      // Reconstruct the payload that was hashed
      const payloadToVerify = {
        complaintId: entry.complaintId,
        action: entry.action,
        timestamp: entry.payloadTimestamp || entry.timestamp, // Fallback if timestamp was stored directly
        data: entry.data
      };

      const recalculatedHash = this.computeHash(payloadToVerify, prevHash);

      if (recalculatedHash !== entry.hash) {
        return { 
          isValid: false, 
          tamperedIndex: i, 
          details: `Integrity breach detected at entry #${i+1} (${entry.action}). Computed hash does not match stored hash.`
        };
      }
    }

    return { isValid: true, tamperedIndex: null, details: "Chain verified. All records are authentic and untampered." };
  },

  /**
   * Adds an entry to the specific complaint receipt
   */
  async addReceiptEntry(complaintId: string, action: string, data: any) {
    try {
      const receiptsRef = collection(db, 'receipts');
      const q = query(receiptsRef, where('complaintId', '==', complaintId), orderBy('timestamp', 'desc'), limit(1));
      const snap = await getDocs(q);

      let prevHash = "GENESIS_RECEPT";
      if (!snap.empty) {
        prevHash = snap.docs[0].data().hash;
      }

      const payload = {
        complaintId,
        action,
        timestamp: new Date().toISOString(),
        data
      };

      const hash = this.computeHash(payload, prevHash);

      await addDoc(collection(db, 'receipts'), {
        complaintId: payload.complaintId,
        action: payload.action,
        data: payload.data,
        payloadTimestamp: payload.timestamp, // Store the string timestamp used for hashing
        prevHash,
        hash,
        timestamp: serverTimestamp() 
      });

      return hash;
    } catch (error) {
      console.error("Failed to add receipt entry:", error);
      return null;
    }
  }
};

import React from 'react';
import { dbService } from '../services/dbService';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export function SeedData() {
  const seed = async () => {
    const threads = [
      {
        title: "Contaminated Water Supply in North Ward",
        summary: "Residents have reported yellowish water with a strong chemical odor since April 20th. This is affecting over 200 households.",
        category: "Water & Sanitation",
        location: "North Ward, Sector 4",
        status: "Action Initiated",
        urgencyScore: 92,
        confidenceScore: 88,
        memberCount: 45,
        supportCount: 128,
        evidenceCount: 12,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      },
      {
        title: "Frequent Power Outages during Exam Season",
        summary: "Unscheduled load shedding occurring 4-5 times daily, impacting student preparation. No official notification from DISCOM.",
        category: "Electricity",
        location: "Kolar District Centre",
        status: "Under Review",
        urgencyScore: 78,
        confidenceScore: 65,
        memberCount: 112,
        supportCount: 340,
        evidenceCount: 5,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      },
      {
        title: "Irregular MGNREGA Payment Cycles",
        summary: "Workers haven't received wage payments for the last 3 fortnights. Local official reports technical delay in PFMS.",
        category: "MGNREGA / Labor",
        location: "Hoskote Village",
        status: "Processing",
        urgencyScore: 85,
        confidenceScore: 72,
        memberCount: 67,
        supportCount: 156,
        evidenceCount: 8,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }
    ];

    try {
      for (const t of threads) {
        await addDoc(collection(db, 'threads'), t);
      }
      alert("Seed data populated!");
    } catch (err) {
      console.error(err);
      alert("Seed failed - check console.");
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-[200]">
      <button 
        onClick={seed}
        className="px-3 py-1 bg-black/10 text-[10px] rounded hover:bg-black/20 font-mono transition-colors"
      >
        [INTERNAL] SEED DATA
      </button>
    </div>
  );
}

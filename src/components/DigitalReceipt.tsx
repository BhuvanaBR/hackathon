import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Clock, 
  Hash, 
  Link as LinkIcon, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { receiptService, AuditEntry } from '../services/receiptService';
import { cn } from '../lib/utils';

interface DigitalReceiptProps {
  complaintId: string;
  complaintToken?: string;
}

export function DigitalReceipt({ complaintId, complaintToken }: DigitalReceiptProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [verification, setVerification] = useState<{ 
    isValid: boolean; 
    tamperedIndex: number | null; 
    details: string;
    isVerifying: boolean;
  } | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  useEffect(() => {
    loadChain();
  }, [complaintId]);

  const loadChain = async () => {
    const data = await receiptService.getAuditEntries(complaintId);
    setEntries(data);
  };

  const handleVerify = async () => {
    setVerification(prev => ({ ...(prev || { isValid: true, tamperedIndex: null, details: '', isVerifying: true }), isVerifying: true }));
    // Add small artificial delay for feel
    await new Promise(resolve => setTimeout(resolve, 800));
    const result = await receiptService.verifyChain(entries);
    setVerification({ ...result, isVerifying: false });
  };

  return (
    <div className="bg-white rounded-[2rem] border border-black/5 shadow-sm overflow-hidden">
      <div className="bg-[#141414] p-8 text-white">
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
               <ShieldCheck className="w-5 h-5 text-[#FF6321]" />
               <h3 className="text-xl font-black uppercase tracking-tight">Digital Trust Receipt</h3>
            </div>
            <p className="text-[10px] font-mono text-white/40 uppercase tracking-widest">TAMPER-PROOF AUDIT CHAIN • SHA-256</p>
          </div>
          <button 
            onClick={handleVerify}
            disabled={verification?.isVerifying || entries.length === 0}
            className={cn(
              "px-5 py-2 rounded-xl font-black text-[10px] uppercase transition-all flex items-center gap-2",
              verification?.isValid === false ? "bg-red-500 text-white" : "bg-[#FF6321] text-white hover:scale-105 active:scale-95"
            )}
          >
            {verification?.isVerifying ? (
              <span className="flex items-center gap-2">
                <Hash className="w-3 h-3 animate-spin" /> Verifying...
              </span>
            ) : (
              <>
                <ShieldCheck className="w-3 h-3" />
                Verify Integrity
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap gap-4 items-center p-4 bg-white/5 rounded-2xl border border-white/10">
          <div className="flex-1 min-w-[200px]">
            <p className="text-[9px] font-mono text-white/30 uppercase mb-1">Complaint Token</p>
            <p className="text-xs font-black truncate">{complaintToken || 'LEGACY-SYSTEM-RECORD'}</p>
          </div>
          <div className="flex-1 min-w-[200px]">
             <p className="text-[9px] font-mono text-white/30 uppercase mb-1">Blockchain ID</p>
             <p className="text-xs font-black truncate">{complaintId}</p>
          </div>
          {verification && !verification.isVerifying && (
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase",
              verification.isValid ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
            )}>
              {verification.isValid ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              {verification.isValid ? 'Verified Authentic' : 'Tamper Detected'}
            </div>
          )}
        </div>
      </div>

      <div className="p-8 space-y-6">
        <h4 className="text-[10px] font-black uppercase tracking-widest opacity-30">Transaction History</h4>
        
        <div className="space-y-4">
          {entries.length === 0 ? (
            <div className="text-center py-10 opacity-30">
              <Clock className="w-8 h-8 mx-auto mb-2" />
              <p className="text-xs font-bold uppercase">No Audit Logs Found</p>
            </div>
          ) : (
            entries.map((entry, idx) => (
              <div 
                key={entry.id || idx}
                className={cn(
                  "relative pl-8 border-l-2 transition-colors",
                  verification?.isValid === false && idx >= (verification.tamperedIndex || 0) 
                    ? "border-red-500/40" 
                    : "border-black/5"
                )}
              >
                <div className={cn(
                  "absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 bg-white flex items-center justify-center",
                  verification?.isValid === false && idx === verification.tamperedIndex 
                    ? "border-red-500 text-red-500" 
                    : verification?.isValid && !verification.isVerifying
                      ? "border-green-500 text-green-500"
                      : "border-black/10 text-black/20"
                )}>
                  {verification?.isValid && !verification.isVerifying ? (
                    <CheckCircle2 className="w-2 h-2" />
                  ) : (
                    <div className="w-1.5 h-1.5 rounded-full bg-current" />
                  )}
                </div>

                <div className="bg-black/[0.02] border border-black/5 rounded-2xl p-4 hover:border-black/10 transition-all">
                  <div className="flex justify-between items-start mb-2 text-left">
                    <div>
                      <span className="text-[9px] font-mono font-black uppercase opacity-30 mb-1 block">Entry #{idx + 1}</span>
                      <h5 className="text-sm font-black text-[#141414]">{entry.action.replace('_', ' ')}</h5>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-bold opacity-30">{new Date(entry.timestamp?.seconds * 1000 || entry.timestamp).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-4 pt-4 border-t border-black/5">
                    <div className="flex-1">
                      <p className="text-[8px] font-mono text-black/30 uppercase mb-1">Previous Hash</p>
                      <p className="text-[8px] font-mono truncate opacity-60">{entry.prevHash}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-[8px] font-mono text-black/30 uppercase mb-1">Current Hash</p>
                      <p className="text-[8px] font-mono truncate font-black text-[#FF6321]">{entry.hash}</p>
                    </div>
                    <button 
                      onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
                      className="p-2 hover:bg-black/5 rounded-lg transition-all"
                    >
                      {expandedIndex === idx ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>

                  <AnimatePresence>
                    {expandedIndex === idx && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 p-4 bg-black text-white rounded-xl font-mono text-[10px] overflow-x-auto whitespace-pre">
                          {JSON.stringify(entry.data || entry.payload, null, 2)}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {verification && (
        <div className={cn(
          "px-8 py-4 text-xs font-bold border-t",
          verification.isValid ? "bg-green-50 text-green-700 border-green-100" : "bg-red-50 text-red-700 border-red-100"
        )}>
          {verification.details}
        </div>
      )}
    </div>
  );
}

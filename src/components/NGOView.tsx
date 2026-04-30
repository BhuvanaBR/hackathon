import React, { useState } from 'react';
import { 
  Users, 
  FileText, 
  CheckCircle, 
  MapPin, 
  MessageSquare, 
  Plus, 
  Search, 
  Filter,
  Check,
  ShieldCheck,
  Globe,
  Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface NGOViewProps {
  profile: any;
}

export function NGOView({ profile }: NGOViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'cases' | 'submit' | 'community'>('cases');
  
  const mockNGOData = {
    casesFiled: 42,
    resolved: 28,
    activevillages: ['Malur', 'Hoskote', 'Kolar Gold Fields'],
    communityImpact: 1200
  };

  const filedComplaints = [
    { id: 'NGO-101', title: 'Street Light Issue', location: 'Malur', status: 'processing', date: '2 days ago' },
    { id: 'NGO-102', title: 'Water Tank Leakage', location: 'Ward 4', status: 'resolved', date: '1 week ago' },
    { id: 'NGO-103', title: 'Drainage Blockage', location: 'Sidlagatta', status: 'submitted', date: '5 hours ago' },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-[#141414]">Intermediary Hub</h2>
          <p className="text-black/50 text-sm font-medium italic">Empowering Grassroot Voices • Organization: {profile?.organization || 'Village Uplift Trust'}</p>
        </div>
        <div className="flex items-center gap-3">
           <button 
             onClick={() => setActiveSubTab('submit')}
             className="flex items-center gap-2 px-6 py-3 bg-[#FF6321] text-white rounded-xl font-bold text-xs shadow-xl shadow-[#FF6321]/20 hover:scale-[1.02] active:scale-95 transition-all"
           >
             <Plus className="w-4 h-4" />
             File Bulk Reports
           </button>
        </div>
      </div>

      {/* NGO Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Advocated Issues', value: mockNGOData.casesFiled, icon: FileText },
          { label: 'Success Rate', value: `${mockNGOData.resolved}`, icon: CheckCircle },
          { label: 'Coverage Area', value: mockNGOData.activevillages.length, icon: MapPin },
          { label: 'Lives Impacted', value: mockNGOData.communityImpact, icon: Globe },
        ].map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-8 rounded-[2.5rem] border border-black/5 shadow-sm"
          >
            <div className="w-10 h-10 bg-black/5 rounded-xl flex items-center justify-center mb-6">
              <m.icon className="w-5 h-5 text-[#FF6321]" />
            </div>
            <p className="text-[10px] uppercase font-mono font-black opacity-30 mb-1">{m.label}</p>
            <h3 className="text-3xl font-black">{m.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="flex gap-1 p-1 bg-black/5 rounded-2xl w-fit">
        {[
          { id: 'cases', label: 'Case Management', icon: FileText },
          { id: 'community', label: 'Village Validation', icon: Users },
          { id: 'submit', label: 'Rapid Submission', icon: Plus },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as any)}
            className={cn(
              "px-6 py-3 rounded-xl text-xs font-black uppercase flex items-center gap-2 transition-all",
              activeSubTab === tab.id ? "bg-white text-black shadow-sm" : "text-black/40 hover:text-black/60"
            )}
          >
            <tab.icon className="w-3 h-3" />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === 'cases' && (
          <motion.div 
            key="cases"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black">Active Advocacy Threads</h3>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 opacity-30" />
                    <input placeholder="Search IDs..." className="text-[10px] font-bold bg-black/5 border-0 rounded-lg pl-8 p-2 w-40" />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                {filedComplaints.map(c => (
                  <div key={c.id} className="bg-white p-6 rounded-[2rem] border border-black/5 shadow-sm flex items-center justify-between group hover:shadow-xl transition-all">
                    <div className="flex gap-6 items-center">
                       <div className="w-12 h-12 bg-black text-white rounded-2xl flex items-center justify-center font-black text-xs uppercase group-hover:rotate-6 transition-transform">
                         {c.id.split('-')[1]}
                       </div>
                       <div>
                         <h4 className="font-black text-sm">{c.title}</h4>
                         <div className="flex items-center gap-2 mt-1">
                           <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest">{c.id}</span>
                           <span className="w-1 h-1 bg-black/10 rounded-full" />
                           <span className="text-[10px] font-bold opacity-40 capitalize">{c.location}</span>
                         </div>
                       </div>
                    </div>
                    <div className="text-right">
                       <div className={cn(
                         "px-3 py-1 rounded-full text-[9px] font-black uppercase mb-1 inline-block",
                         c.status === 'resolved' ? 'bg-green-50 text-green-600' : 
                         c.status === 'processing' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                       )}>
                         {c.status}
                       </div>
                       <p className="text-[10px] font-bold opacity-30">{c.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#141414] text-white p-10 rounded-[3rem] shadow-2xl space-y-8 h-fit">
               <div className="flex items-center gap-3">
                  <ShieldCheck className="w-6 h-6 text-[#FF6321]" />
                  <h4 className="text-lg font-black tracking-tight">Trust Verification</h4>
               </div>
               <p className="text-sm text-white/50 leading-relaxed">
                 NGOs act as the verification layer for community issues. By validating a thread, you increase its <b>Confidence Score</b> by 25%.
               </p>
               <div className="space-y-4">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                   <p className="text-[10px] font-black uppercase opacity-40 mb-3 tracking-widest">Global Validation Queue</p>
                   <div className="space-y-3">
                     {[1, 2].map(i => (
                       <div key={i} className="flex items-center justify-between group cursor-pointer">
                         <span className="text-xs font-bold truncate pr-4">Road Construction Delay - Sira</span>
                         <Plus className="w-4 h-4 text-[#FF6321] group-hover:scale-125 transition-transform" />
                       </div>
                     ))}
                   </div>
                 </div>
                 <button className="w-full py-4 bg-white text-black rounded-2xl font-black text-xs">Verify Pinned Issues</button>
               </div>
            </div>
          </motion.div>
        )}

        {activeSubTab === 'submit' && (
          <motion.div 
            key="submit"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-12 rounded-[3.5rem] border border-black/5 shadow-sm max-w-3xl mx-auto text-center"
          >
             <div className="w-20 h-20 bg-black/5 rounded-full flex items-center justify-center mx-auto mb-8 text-[#FF6321]">
               <Plus className="w-10 h-10" />
             </div>
             <h3 className="text-2xl font-black mb-4">Advocate for your community</h3>
             <p className="text-black/50 text-sm mb-10 max-w-sm mx-auto"> NGOs can batch-file complaints verified during field visits to speed up administrative clustering.</p>
             
             <div className="grid gap-6 text-left mb-10">
               <div>
                 <label className="text-[10px] font-black uppercase opacity-40 tracking-widest block mb-2 px-4">Subject of Advocacy</label>
                 <input className="w-full bg-black/5 border-0 rounded-2xl p-4 text-xs font-bold" placeholder="e.g., Seasonal bridge flooding in Hoskote Taluk" />
               </div>
               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="text-[10px] font-black uppercase opacity-40 tracking-widest block mb-2 px-4">Taluk/Village</label>
                   <select className="w-full bg-black/5 border-0 rounded-2xl p-4 text-xs font-bold">
                     <option>Malur</option>
                     <option>Sira</option>
                     <option>Gubbi</option>
                   </select>
                 </div>
                 <div>
                   <label className="text-[10px] font-black uppercase opacity-40 tracking-widest block mb-2 px-4">Urgency</label>
                   <select className="w-full bg-black/5 border-0 rounded-2xl p-4 text-xs font-bold">
                     <option>Medium (Advocacy)</option>
                     <option>High (Critical)</option>
                     <option>Infrastructure (Long Term)</option>
                   </select>
                 </div>
               </div>
               <div>
                 <label className="text-[10px] font-black uppercase opacity-40 tracking-widest block mb-2 px-4">Supporting Data (Verification Link)</label>
                 <div className="flex gap-2">
                   <button className="flex-1 py-4 bg-black/5 rounded-2xl border-2 border-dashed border-black/10 flex items-center justify-center gap-2 text-[10px] font-black uppercase opacity-40">
                     <Share2 className="w-3 h-3" /> Add Evidence Hub
                   </button>
                   <button className="flex-1 py-4 bg-black/5 rounded-2xl border-2 border-dashed border-black/10 flex items-center justify-center gap-2 text-[10px] font-black uppercase opacity-40">
                     <MessageSquare className="w-3 h-3" /> Field Notes
                   </button>
                 </div>
               </div>
             </div>

             <button className="w-full py-5 bg-[#FF6321] text-white rounded-2xl font-black text-sm shadow-2xl shadow-[#FF6321]/20">Submit Advocate Protocol</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

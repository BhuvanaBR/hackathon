import React, { useState, useEffect, useMemo } from 'react';
import { dbService } from '../services/dbService';
import { useVoiceNavigation } from '../hooks/useVoiceNavigation';
import { LiveHeatmap } from './LiveHeatmap';
import { 
  LayoutDashboard, 
  Files, 
  BarChart3, 
  Settings, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight,
  Filter,
  Search,
  MoreVertical,
  ChevronRight,
  MapPin,
  TrendingUp,
  Inbox,
  Users,
  Flame,
  Activity,
  ShieldCheck,
  FileText,
  AlertTriangle,
  ArrowRight,
  BarChart as BarChartIcon,
  PieChart,
  Zap,
  Camera,
  Mic,
  FilterX,
  Eye,
  Upload,
  X,
  Film,
  Check,
  Volume2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

import { InsightsDashboard } from './InsightsDashboard';

interface AuthorityViewProps {
  profile: any;
}

export function AuthorityView({ profile }: AuthorityViewProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'threads' | 'analytics'>('dashboard');
  const [threads, setThreads] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [selectedThread, setSelectedThread] = useState<any>(null);
  const [filter, setFilter] = useState('all');
  
  // Resolution Proof State
  const [isResolving, setIsResolving] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [isResolvedSuccess, setIsResolvedSuccess] = useState(false);

  useEffect(() => {
    loadThreads();
  }, []);

  const loadThreads = async () => {
    try {
      setLoading(true);
      const data = await dbService.getThreads();
      setThreads(data || []);
    } catch (error) {
      console.error("Load failed", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (threadId: string, status: string, note: string) => {
    await dbService.recordAction(threadId, profile.uid, {
      statusUpdate: status,
      note,
      evidenceUrl: '' 
    });
    await loadThreads();
    setSelectedThread(null);
  };

  const metrics = {
    total: threads.length,
    active: threads.filter(t => t.status !== 'resolved').length,
    highUrgency: threads.filter(t => t.urgencyScore > 75).length,
    resolved: threads.filter(t => t.status === 'resolved').length || 1, 
    affectedTotal: threads.reduce((acc, t) => acc + (t.memberCount || 0), 0)
  };

  const criticalIssues = threads
    .filter(t => t.status !== 'resolved')
    .sort((a, b) => (b.urgencyScore || 0) - (a.urgencyScore || 0))
    .slice(0, 3);

  const filteredThreads = threads.filter(t => {
    if (filter === 'all') return true;
    if (filter === 'high') return t.urgencyScore > 75;
    if (filter === 'resolved') return t.status === 'resolved';
    return true;
  });

  const chartData = [
    { name: 'Mon', count: 12 },
    { name: 'Tue', count: 18 },
    { name: 'Wed', count: 15 },
    { name: 'Thu', count: 22 },
    { name: 'Fri', count: 30 },
    { name: 'Sat', count: 10 },
    { name: 'Sun', count: 14 },
  ];

  const playVoiceLog = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-10">
        
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-3xl font-black tracking-tight text-[#141414]">Administrative Portal</h2>
            <p className="text-black/50 text-sm font-medium">Local Governance & Public Grievance Desk • {profile?.district || 'Kolar'}</p>
          </div>
          <div className="flex gap-2">
            {['dashboard', 'threads', 'analytics'].map(t => (
               <button 
                 key={t}
                 onClick={() => setActiveTab(t as any)}
                 className={cn(
                   "px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all",
                   activeTab === t ? "bg-[#141414] text-white" : "text-black/40 hover:bg-black/5"
                 )}
               >
                 {t}
               </button>
            ))}
          </div>
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-10">
            {/* Metrics Ribbon */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Active Clusters', value: metrics.active, icon: Files, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Pending Resolve', value: metrics.total - metrics.resolved, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
                { label: 'Residents Impacted', value: metrics.affectedTotal, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
                { label: 'High Priority', value: metrics.highUrgency, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
              ].map((m, i) => (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-8 rounded-[2.5rem] border border-black/5 shadow-sm hover:shadow-xl transition-all group"
                >
                  <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-all group-hover:scale-110", m.bg, m.color)}>
                    <m.icon className="w-6 h-6" />
                  </div>
                  <p className="text-[10px] uppercase font-mono font-black opacity-30 mb-1">{m.label}</p>
                  <h3 className="text-3xl font-black">{m.value}</h3>
                </motion.div>
              ))}
            </div>

            <LiveHeatmap />

            {/* Critical Issues Section */}
            {criticalIssues.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    Critical Attention Required
                  </h3>
                  <button 
                    onClick={() => setActiveTab('threads')} 
                    className="text-[10px] font-black uppercase text-[#FF6321] hover:underline"
                  >
                    View All Threads
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {criticalIssues.map((issue, i) => (
                    <motion.div
                      key={issue.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => setSelectedThread(issue)}
                      className="bg-white p-6 rounded-[2rem] border-2 border-red-50 shadow-sm hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rounded-full -mr-8 -mt-8" />
                      <div className="flex justify-between items-start mb-4">
                        <div className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-[10px] font-black uppercase">
                          {issue.urgencyScore}% Urgency
                        </div>
                        <Flame className="w-4 h-4 text-red-500 animate-pulse" />
                      </div>
                      <h4 className="font-black text-sm mb-2 group-hover:text-red-600 transition-colors line-clamp-1">{issue.title}</h4>
                      <div className="flex items-center gap-1.5 text-black/40 text-[10px] font-mono font-bold uppercase">
                        <MapPin className="w-3 h-3" />
                        {issue.location}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Performance Snapshot */}
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-black/5 shadow-sm">
                <div className="flex items-center justify-between mb-10">
                   <div>
                     <h3 className="text-xl font-black">Grievance Velocity</h3>
                     <p className="text-xs text-black/40">Weekly trend analysis of unique issue threads.</p>
                   </div>
                   <div className="flex items-center gap-2">
                     <div className="flex items-center gap-1 text-green-500 font-bold text-xs bg-green-50 px-3 py-1 rounded-full">
                       <TrendingUp className="w-3 h-3" />
                       +12%
                     </div>
                   </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#141414" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#141414" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 'bold' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 'bold' }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', padding: '12px 20px' }}
                        itemStyle={{ fontWeight: 'black', fontSize: '14px' }}
                        cursor={{ stroke: '#141414', strokeWidth: 2 }}
                      />
                      <Area type="monotone" dataKey="count" stroke="#141414" fillOpacity={1} fill="url(#colorCount)" strokeWidth={4} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#141414] text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF6321] rounded-full -mr-32 -mt-32 blur-[100px] opacity-20" />
                <h4 className="text-lg font-black mb-1 relative z-10">Clustering Engine</h4>
                <p className="text-white/40 text-[10px] uppercase font-mono font-black mb-8 relative z-10 tracking-widest">Active Processing</p>
                
                <div className="space-y-6 relative z-10">
                  <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/10">
                    <Activity className="w-5 h-5 text-green-400" />
                    <div className="flex-1">
                      <p className="text-xs font-bold">Semantic Grouping</p>
                      <div className="h-1 bg-white/10 rounded-full mt-2">
                        <motion.div initial={{ width: 0 }} animate={{ width: '85%' }} className="h-full bg-green-400 rounded-full shadow-[0_0_10px_rgba(74,222,128,0.5)]" />
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">System is currently processing {metrics.affectedTotal} individual grievances into {metrics.total} local issue threads based on spatial and temporal proximity.</p>
                  
                  <button className="w-full py-4 bg-white text-black rounded-2xl font-black text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl">
                    Review Automated Clusters
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <InsightsDashboard />
          </div>
        )}

        {(activeTab === 'threads' || activeTab === 'dashboard') && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h3 className="text-2xl font-black tracking-tight">Active Issue Threads</h3>
                <p className="text-black/40 text-sm">Collective community grievances ranked by impact.</p>
              </div>
              <div className="flex items-center gap-3">
                 <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-30 group-focus-within:opacity-100 transition-opacity" />
                    <input 
                      placeholder="Search unique ID or Title..." 
                      className="bg-white border border-black/5 rounded-2xl pl-12 pr-6 py-4 text-sm font-medium focus:ring-4 focus:ring-black/5 transition-all w-full md:w-80 shadow-sm"
                    />
                 </div>
                 <div className="flex gap-1 p-1 bg-black/5 rounded-xl">
                    {['all', 'high', 'resolved'].map(t => (
                      <button
                        key={t}
                        onClick={() => setFilter(t)}
                        className={cn(
                          "px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all tracking-wider",
                          filter === t ? "bg-white text-black shadow-sm" : "text-black/30 hover:text-black/50"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                 </div>
              </div>
            </div>

            <div className="grid gap-6">
              {loading ? (
                Array(3).fill(0).map((_, i) => <div key={i} className="h-32 bg-black/5 rounded-[2.5rem] animate-pulse" />)
              ) : filteredThreads.length === 0 ? (
                <div className="text-center py-20 bg-black/[0.02] rounded-[3rem] border-2 border-dashed border-black/5">
                   <Inbox className="w-16 h-16 text-black/10 mx-auto mb-4" />
                   <h4 className="text-xl font-bold opacity-30">No active threads in queue</h4>
                </div>
              ) : (
                filteredThreads.map((thread) => (
                  <motion.div
                    key={thread.id}
                    layoutId={thread.id}
                    onClick={() => setSelectedThread(thread)}
                    className="bg-white p-8 rounded-[2.5rem] border border-black/5 shadow-sm hover:shadow-2xl transition-all cursor-pointer group flex flex-col md:flex-row md:items-center justify-between gap-10"
                  >
                    <div className="flex-1 flex gap-8">
                       <div className="w-20 h-20 bg-black/5 rounded-[2rem] flex flex-col items-center justify-center shrink-0 group-hover:bg-[#FF6321] group-hover:text-white transition-all transform group-hover:rotate-3 shadow-inner">
                          <p className="text-2xl font-black">{thread.memberCount || 0}</p>
                          <p className="text-[8px] font-black uppercase opacity-50">Impact</p>
                       </div>
                       <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                             {thread.isEscalated && (
                               <div className="px-3 py-1 rounded-full bg-[#141414] text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 animate-pulse">
                                  <AlertCircle className="w-3 h-3 text-[#FF6321]" />
                                  Escalated L{thread.escalationLevel}
                               </div>
                             )}
                             <div className={cn(
                               "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5",
                               thread.urgencyScore > 75 ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                             )}>
                               {thread.urgencyScore > 75 ? <Flame className="w-3 h-3" /> : <Activity className="w-3 h-3" />}
                               {thread.urgencyScore > 75 ? 'Critical' : 'Routine'}
                             </div>
                             <p className="text-[10px] font-mono opacity-30 font-black">REF: {thread.id?.substring(0, 8)}</p>
                          </div>
                          <h4 className="text-xl font-black mb-1 group-hover:text-[#FF6321] transition-colors line-clamp-1">{thread.title}</h4>
                          <p className="text-black/50 text-sm line-clamp-1 italic">"{thread.summary}"</p>
                       </div>
                    </div>

                    <div className="flex items-center gap-10">
                       <div className="hidden xl:flex items-center gap-4">
                          <div className="text-right">
                             <p className="text-[9px] uppercase font-mono font-black opacity-30">Trust Index</p>
                             <div className="flex items-center gap-2 justify-end">
                                <span className="text-sm font-black">{thread.confidenceScore || 0}%</span>
                                <div className="w-12 h-1.5 bg-black/5 rounded-full overflow-hidden">
                                   <div className="h-full bg-green-500 rounded-full" style={{ width: `${thread.confidenceScore}%` }} />
                                </div>
                             </div>
                          </div>
                       </div>
                       
                       <div className="bg-black/5 h-12 w-px hidden md:block" />

                       <div className="flex items-center gap-4">
                          <div className="text-right">
                             <p className="text-[9px] uppercase font-mono font-black opacity-30">Resolution</p>
                             <p className="text-sm font-black capitalize">{thread.status || 'Active'}</p>
                          </div>
                          <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center group-hover:bg-[#FF6321] transition-all transform group-hover:translate-x-2">
                             <ChevronRight className="w-6 h-6" />
                          </div>
                       </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        )}
      {/* Detail Modal Overlay */}
      <AnimatePresence>
        {selectedThread && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 md:p-10"
          >
            <div 
              className="absolute inset-0 bg-black/70 backdrop-blur-xl"
              onClick={() => setSelectedThread(null)}
            />
            <motion.div
              initial={{ scale: 0.9, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 50 }}
              className="bg-white w-full max-w-5xl max-h-[90vh] rounded-[4rem] shadow-4xl relative z-10 overflow-hidden flex flex-col"
            >
              <div className="bg-[#141414] p-12 text-white flex justify-between items-start shrink-0">
                <div className="max-w-3xl">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="px-4 py-1.5 bg-[#FF6321]/20 text-[#FF6321] rounded-full text-[10px] font-black uppercase tracking-widest border border-[#FF6321]/30">
                      {selectedThread.category}
                    </div>
                    {selectedThread.isEscalated && (
                      <div className="px-4 py-1.5 bg-[#141414] text-white rounded-full text-[10px] font-black uppercase tracking-widest border border-[#FF6321]/50 flex items-center gap-2">
                        <AlertCircle className="w-3 h-3 text-[#FF6321]" />
                        Escalated to L{selectedThread.escalationLevel}
                      </div>
                    )}
                    <span className="text-white/30 text-[10px] font-mono tracking-widest font-black uppercase flex items-center gap-2">
                      <MapPin className="w-3 h-3" />
                      {selectedThread.location}
                    </span>
                  </div>
                  <h3 className="text-4xl font-black mb-4 tracking-tight leading-tight">{selectedThread.title}</h3>
                  <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 backdrop-blur-md">
                     <p className="text-white/70 text-base leading-relaxed italic">"{selectedThread.summary}"</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedThread(null)}
                  className="w-14 h-14 bg-white/10 hover:bg-white/20 rounded-2xl flex items-center justify-center transition-all group"
                >
                  <FilterX className="w-6 h-6 text-white group-hover:scale-90 transition-transform" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-12 bg-[#fdfcfb]">
                <div className="grid lg:grid-cols-3 gap-12">
                  <div className="lg:col-span-2 space-y-12">
                    <section>
                      <h5 className="text-[11px] uppercase font-mono font-black opacity-30 mb-6 tracking-widest">Evidence Repository</h5>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className="aspect-square bg-black/[0.03] rounded-3xl border border-black/5 flex items-center justify-center group hover:border-[#FF6321]/50 transition-colors">
                             <FileText className="w-8 h-8 opacity-10 group-hover:opacity-100 group-hover:text-[#FF6321] transition-all" />
                          </div>
                        ))}
                      </div>
                    </section>

                    <section>
                      <h5 className="text-[11px] uppercase font-mono font-black opacity-30 mb-6 tracking-widest">Source Cluster (Individual Reports)</h5>
                      <div className="space-y-4 max-h-64 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-black/10">
                        {selectedThread.reports?.length > 0 ? (
                          selectedThread.reports.map((report: any, i: number) => (
                            <div key={i} className="p-4 bg-white rounded-2xl border border-black/5 shadow-sm hover:border-[#FF6321]/30 transition-colors">
                               <div className="flex justify-between items-start mb-2">
                                 <div className="flex items-center gap-2">
                                   <div className="w-6 h-6 bg-black/5 rounded-full flex items-center justify-center text-[8px] font-black">
                                     {i + 1}
                                   </div>
                                   <span className="text-[9px] font-mono font-bold opacity-30">TKN-{report.token?.substring(0, 8) || 'A28X-XXXX'}</span>
                                 </div>
                                 <span className={cn(
                                   "text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full",
                                   report.isIdentityDisclosed ? "bg-green-50 text-green-600 border border-green-100" : "bg-[#FF6321]/10 text-[#FF6321] border border-[#FF6321]/20"
                                 )}>
                                   {report.isIdentityDisclosed ? 'ID Disclosed' : 'Abstracted'}
                                 </span>
                               </div>
                               <p className="text-xs text-black/70 leading-relaxed italic mb-2">"{report.text}"</p>
                               
                               {report.source === 'IVR' && (
                                 <button 
                                   onClick={(e) => { e.stopPropagation(); playVoiceLog(report.text); }}
                                   className="flex items-center gap-2 px-3 py-1.5 bg-[#FF6321]/10 text-[#FF6321] rounded-lg text-[10px] font-black uppercase mb-3 hover:bg-[#FF6321]/20 transition-colors"
                                 >
                                   <Volume2 className="w-3 h-3" />
                                   Listen to Voice Log (Sim)
                                 </button>
                               )}

                               <div className="flex items-center gap-2 mt-2 pt-2 border-t border-black/5 text-[10px] font-bold">
                                  {report.isIdentityDisclosed ? (
                                    <>
                                      <ShieldCheck className="w-3 h-3 text-green-600" />
                                      <span className="text-black/60">Subject: <span className="text-black">{report.disclosedName}</span> • <span className="opacity-60">{report.disclosedContact}</span></span>
                                    </>
                                  ) : (
                                    <>
                                      <Users className="w-3 h-3 text-black/30" />
                                      <span className="text-black/30 italic">Identity encrypted by GramSetu Privacy Layer</span>
                                    </>
                                  )}
                               </div>
                            </div>
                          ))
                        ) : (
                          [1, 2, 3].map(i => (
                            <div key={i} className="p-4 bg-white rounded-2xl border border-black/5 shadow-sm">
                               <div className="flex justify-between items-start mb-2">
                                 <span className="text-[9px] font-mono font-bold opacity-30">TKN-{Math.random().toString(36).substring(7).toUpperCase()}</span>
                                 <span className="text-[9px] font-mono font-bold text-[#FF6321] uppercase">Verified</span>
                               </div>
                               <p className="text-xs text-black/70 leading-relaxed line-clamp-2">"The {selectedThread.category.toLowerCase()} issue in this ward is getting worse. Multiple residents have noticed..."</p>
                            </div>
                          ))
                        )}
                      </div>
                    </section>

                    <section>
                       <div className="flex items-center justify-between mb-6">
                         <h5 className="text-[11px] uppercase font-mono font-black opacity-30 tracking-widest">Community Impact Intelligence</h5>
                         <div className="flex items-center gap-1 text-[10px] font-black uppercase text-green-600">
                            <TrendingUp className="w-3 h-3" />
                            Stable Growth
                         </div>
                       </div>
                       <div className="grid grid-cols-3 gap-6">
                          <div className="p-6 bg-white rounded-3xl border border-black/5 shadow-sm text-center">
                             <p className="text-2xl font-black">{selectedThread.supportCount || 0}</p>
                             <p className="text-[9px] uppercase font-mono opacity-40 font-bold">Supporters</p>
                          </div>
                          <div className="p-6 bg-white rounded-3xl border border-black/5 shadow-sm text-center">
                             <p className="text-2xl font-black">{selectedThread.memberCount || 0}</p>
                             <p className="text-[9px] uppercase font-mono opacity-40 font-bold">Affected</p>
                          </div>
                          <div className="p-6 bg-white rounded-3xl border border-black/5 shadow-sm text-center">
                             <p className="text-2xl font-black">{selectedThread.evidenceCount || 0}</p>
                             <p className="text-[9px] uppercase font-mono opacity-40 font-bold">Attachments</p>
                          </div>
                       </div>
                    </section>
                  </div>

                  <aside className="space-y-8">
                    <div className="bg-[#f8f9fa] border border-black/5 p-8 rounded-[2.5rem] shadow-inner space-y-8 sticky top-0">
                      <div className="space-y-6">
                        <h4 className="text-sm font-black flex items-center gap-2">
                           <Zap className="w-4 h-4 text-[#FF6321]" />
                           Operational Directives
                        </h4>
                        
                        <div className="space-y-4">
                           <div className="p-4 bg-white rounded-2xl border border-black/5">
                              <p className="text-[9px] uppercase font-mono font-black opacity-30 mb-2">Assign Verifying Officer</p>
                              <select className="w-full bg-black/5 border-0 rounded-xl text-xs font-bold py-3 focus:ring-2 focus:ring-[#FF6321]">
                                 <option>Inspector R. Sharma</option>
                                 <option>Officer S. Kumar</option>
                                 <option>Field Agent Anita V.</option>
                                 <option>Unassigned (Auto-Queue)</option>
                              </select>
                           </div>

                           <div className="space-y-2">
                              <p className="text-[9px] uppercase font-mono font-black opacity-30">Change System Status</p>
                              <div className="grid grid-cols-1 gap-2">
                                 {[
                                    { label: 'Reviewing', icon: Eye, color: 'text-blue-500' },
                                    { label: 'Processing', icon: Activity, color: 'text-amber-500' },
                                    { label: 'Resolved', icon: CheckCircle2, color: 'text-green-500' }
                                 ].map(s => (
                                    <button
                                      key={s.label}
                                      onClick={() => handleAction(selectedThread.id, s.label.toLowerCase(), `Bureaucratic transition to ${s.label}.`)}
                                      className={cn(
                                        "w-full py-4 rounded-2xl text-xs font-bold transition-all border text-left px-4 flex items-center justify-between group",
                                        selectedThread.status === s.label.toLowerCase() 
                                          ? "bg-[#141414] text-white border-[#141414]" 
                                          : "bg-white text-black/60 border-black/5 hover:border-black/10"
                                      )}
                                    >
                                      <div className="flex items-center gap-2">
                                        <s.icon className={cn("w-3 h-3", selectedThread.status === s.label.toLowerCase() ? "text-[#FF6321]" : s.color)} />
                                        {s.label}
                                      </div>
                                      <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </button>
                                 ))}
                              </div>
                           </div>
                        </div>

                        <div className="pt-6 border-t border-black/10">
                           {!isResolving ? (
                             <button 
                               onClick={() => setIsResolving(true)}
                               className="w-full py-5 bg-[#FF6321] text-white rounded-2xl font-black text-xs shadow-2xl shadow-[#FF6321]/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                             >
                                <CheckCircle2 className="w-4 h-4" />
                                Initiate Resolution
                             </button>
                           ) : isResolvedSuccess ? (
                             <motion.div 
                               initial={{ opacity: 0, scale: 0.9 }}
                               animate={{ opacity: 1, scale: 1 }}
                               className="p-6 bg-green-500 text-white rounded-[2rem] text-center space-y-2 shadow-2xl shadow-green-500/20"
                             >
                               <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
                                 <Check className="w-6 h-6" />
                               </div>
                               <h5 className="font-bold text-sm">Proof recorded successfully</h5>
                               <p className="text-[10px] opacity-70">Resolution broadcasted to community threads.</p>
                             </motion.div>
                           ) : (
                             <motion.div 
                               initial={{ opacity: 0, y: 10 }}
                               animate={{ opacity: 1, y: 0 }}
                               className="space-y-4"
                             >
                               <div className="flex items-center justify-between">
                                 <h5 className="text-[10px] font-black uppercase opacity-40">Resolution Evidence</h5>
                                 <button onClick={() => setIsResolving(false)} className="opacity-30 hover:opacity-100"><X className="w-3 h-3" /></button>
                               </div>

                               {/* Media Upload Area */}
                               <div 
                                 onClick={() => setAttachedFile('mock_evidence.jpg')}
                                 className={cn(
                                   "aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all cursor-pointer relative overflow-hidden",
                                   attachedFile ? "border-green-500 bg-green-50" : "border-black/10 bg-white hover:bg-black/5"
                                 )}
                               >
                                 {attachedFile ? (
                                   <>
                                     <CheckCircle2 className="w-8 h-8 text-green-500" />
                                     <p className="text-[10px] font-bold text-green-600">evidence_capture.png</p>
                                   </>
                                 ) : (
                                   <>
                                     <div className="flex gap-2">
                                       <Camera className="w-4 h-4 opacity-30" />
                                       <Mic className="w-4 h-4 opacity-30" />
                                       <Film className="w-4 h-4 opacity-30" />
                                     </div>
                                     <p className="text-[10px] font-bold opacity-30 text-center px-4">Drag resolution media or Click to Upload</p>
                                   </>
                                 )}
                               </div>

                               <textarea 
                                 placeholder="Describe the final action taken..."
                                 value={resolutionNote}
                                 onChange={(e) => setResolutionNote(e.target.value)}
                                 className="w-full bg-white border border-black/5 rounded-2xl p-4 text-xs font-medium focus:ring-4 focus:ring-black/5 transition-all h-24 resize-none"
                               />

                               <button 
                                 disabled={!attachedFile || !resolutionNote}
                                 onClick={async () => {
                                   await handleAction(selectedThread.id, 'resolved', resolutionNote);
                                   setIsResolvedSuccess(true);
                                   setTimeout(() => {
                                     setSelectedThread(null);
                                     setIsResolvedSuccess(false);
                                     setIsResolving(false);
                                     setResolutionNote('');
                                     setAttachedFile(null);
                                   }, 2000);
                                 }}
                                 className="w-full py-5 bg-black text-white rounded-2xl font-black text-xs shadow-xl disabled:opacity-30 flex items-center justify-center gap-2"
                               >
                                  <ShieldCheck className="w-4 h-4" />
                                  Verify & Close Issue
                               </button>
                             </motion.div>
                           )}
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

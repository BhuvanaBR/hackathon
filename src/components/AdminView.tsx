import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ShieldAlert, 
  Activity, 
  TrendingUp, 
  Plus, 
  Settings, 
  ChevronRight, 
  AlertTriangle,
  Database,
  Globe,
  Search,
  Filter,
  Map as MapIcon
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { dbService } from '../services/dbService';
import { LiveHeatmap } from './LiveHeatmap';

interface AdminViewProps {
  profile: any;
}

export function AdminView({ profile }: AdminViewProps) {
  const [authorities, setAuthorities] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalGrievances: 0,
    resolvedRate: 0,
    avgResponseTime: 0,
    activeAuthorities: 0
  });

  useEffect(() => {
    // Mocking some admin data
    setStats({
      totalGrievances: 1240,
      resolvedRate: 84,
      avgResponseTime: 18, 
      activeAuthorities: 15
    });
    
    setAuthorities([
      { id: '1', name: 'Inspector R. Sharma', department: 'Public Works', status: 'active', loads: 12 },
      { id: '2', name: 'Officer S. Kumar', department: 'Sanitation', status: 'busy', loads: 24 },
      { id: '3', name: 'Field Agent Anita V.', department: 'Water Supply', status: 'active', loads: 8 },
    ]);
  }, []);

  const systemHealthData = [
    { name: 'Mon', load: 45 },
    { name: 'Tue', load: 52 },
    { name: 'Wed', load: 48 },
    { name: 'Thu', load: 70 },
    { name: 'Fri', load: 61 },
    { name: 'Sat', load: 34 },
    { name: 'Sun', load: 40 },
  ];

  const categoryDistribution = [
    { name: 'Infrastructure', value: 400 },
    { name: 'Sanitation', value: 300 },
    { name: 'Power', value: 300 },
    { name: 'Others', value: 200 },
  ];

  const COLORS = ['#FF6321', '#141414', '#5D5D5D', '#A3A3A3'];

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-[#141414]">Root Administrator</h2>
          <p className="text-black/50 text-sm font-medium italic">System-wide Governance & Infrastructure Control • ID: ADMIN-ALPHA-9</p>
        </div>
        <div className="flex items-center gap-3">
           <button className="flex items-center gap-2 px-6 py-3 bg-[#FF6321] text-white rounded-xl font-bold text-xs shadow-xl shadow-[#FF6321]/20 hover:scale-[1.02] active:scale-95 transition-all">
             <Plus className="w-4 h-4" />
             Onboard Authority
           </button>
           <button className="p-3 bg-black/5 hover:bg-black/10 rounded-xl transition-all">
             <Settings className="w-5 h-5 opacity-40" />
           </button>
        </div>
      </div>

      {/* Admin Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Network Throughput', value: stats.totalGrievances, icon: Database, trend: '+5.2%' },
          { label: 'Global Resolution', value: `${stats.resolvedRate}%`, icon: ShieldAlert, trend: '+1.8%' },
          { label: 'Avg Latency (Hr)', value: stats.avgResponseTime, icon: Activity, trend: '-2.4%' },
          { label: 'Active Nodes', value: stats.activeAuthorities, icon: Globe, trend: '+2' },
        ].map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-8 rounded-[2.5rem] border border-black/5 shadow-sm"
          >
            <div className="flex justify-between items-start mb-6">
               <div className="w-10 h-10 bg-black/5 rounded-xl flex items-center justify-center">
                 <m.icon className="w-5 h-5 text-[#FF6321]" />
               </div>
               <span className={cn(
                 "text-[10px] font-black px-2 py-1 rounded-full",
                 m.trend.startsWith('+') ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
               )}>
                 {m.trend}
               </span>
            </div>
            <p className="text-[10px] uppercase font-mono font-black opacity-30 mb-1">{m.label}</p>
            <h3 className="text-3xl font-black">{m.value}</h3>
          </motion.div>
        ))}
      </div>

      {/* Live Heatmap Integration - CORE REQUIREMENT */}
      <div className="w-full">
         <LiveHeatmap />
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* System Load Chart */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-black/5 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black">Routing Velocity</h3>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#FF6321] rounded-full" />
                <span className="text-[10px] font-bold opacity-40 uppercase">Efficiency Index</span>
              </div>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={systemHealthData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                <Tooltip />
                <Area type="monotone" dataKey="load" stroke="#FF6321" fill="#FF6321" fillOpacity={0.05} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distribution */}
        <div className="bg-white p-10 rounded-[3rem] border border-black/5 shadow-sm">
          <h3 className="text-xl font-black mb-8 text-center">Inflow Context</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4">
            {categoryDistribution.map((c, i) => (
              <div key={c.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  <span className="text-xs font-bold opacity-60">{c.name}</span>
                </div>
                <span className="text-xs font-black">{Math.round((c.value / 1200) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Authority Management */}
        <div className="bg-white p-10 rounded-[3rem] border border-black/5 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black">Managed Authorities</h3>
            <button className="text-[10px] font-black uppercase text-[#FF6321] hover:underline">View Fleet Status</button>
          </div>
          <div className="space-y-4">
            {authorities.map(auth => (
              <div key={auth.id} className="p-4 bg-black/[0.02] border border-black/5 rounded-2xl flex items-center justify-between group hover:border-[#FF6321]/30 transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-xl border border-black/5 flex items-center justify-center">
                    <Users className="w-5 h-5 text-[#FF6321]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black">{auth.name}</h4>
                    <p className="text-[10px] font-bold opacity-30 uppercase">{auth.department}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1.5 justify-end mb-1">
                    <div className={cn("w-1.5 h-1.5 rounded-full", auth.status === 'active' ? 'bg-green-500' : 'bg-amber-500')} />
                    <span className="text-[10px] font-black uppercase opacity-40">{auth.status}</span>
                  </div>
                  <p className="text-xs font-black">{auth.loads} Tasks</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Escalation Control */}
        <div className="bg-[#141414] text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF6321] rounded-full -mr-32 -mt-32 blur-[100px] opacity-20" />
          <h3 className="text-xl font-black mb-1 relative z-10">Escalation Engine</h3>
          <p className="text-white/40 text-[10px] uppercase font-mono font-black mb-8 relative z-10 tracking-widest">Global Watcher</p>
          
          <div className="space-y-6 relative z-10">
            <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem]">
               <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  <p className="text-sm font-black">4 Issues at L2 Threshold</p>
               </div>
               <p className="text-xs text-white/50 leading-relaxed mb-6">
                 Issues tagged in <span className="text-white font-bold">'Power Supply'</span> have exceeded 48hr response window in 2 clusters. Auto-escalation initialized.
               </p>
               <button className="w-full py-4 bg-white text-black rounded-2xl font-black text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl">
                 Override & Reroute Logic
               </button>
            </div>

            <div className="flex items-center justify-between text-[10px] font-black uppercase opacity-40">
              <span>Next Global Audit</span>
              <span className="font-mono text-white">04:22:12</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

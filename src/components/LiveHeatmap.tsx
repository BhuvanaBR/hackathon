import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Map as MapIcon, 
  AlertCircle, 
  TrendingUp, 
  Users, 
  ChevronRight,
  Activity,
  Zap
} from 'lucide-react';
import { cn } from '../lib/utils';
import { dbService } from '../services/dbService';

interface RegionData {
  id: string;
  name: string;
  count: number;
  urgency: number; // 0-1
  resolved: number;
  intensity: number; // 0-100
  topIssue: string;
  coords: { x: number; y: number };
}

export function LiveHeatmap() {
  const [regions, setRegions] = useState<RegionData[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<RegionData | null>(null);
  const [loading, setLoading] = useState(true);

  // Mocking real-time regional aggregation
  // In a real app, this would use an onSnapshot listener on a 'regional_stats' collection
  useEffect(() => {
    const timer = setTimeout(() => {
      const mockRegions: RegionData[] = [
        { id: 'R1', name: 'Malur North', count: 42, urgency: 0.8, resolved: 12, intensity: 85, topIssue: 'Water Quality', coords: { x: 30, y: 40 } },
        { id: 'R2', name: 'Sidlagatta', count: 18, urgency: 0.3, resolved: 15, intensity: 25, topIssue: 'Road Repair', coords: { x: 70, y: 30 } },
        { id: 'R3', name: 'Kolar Central', count: 89, urgency: 0.9, resolved: 20, intensity: 92, topIssue: 'Power Outage', coords: { x: 50, y: 60 } },
        { id: 'R4', name: 'Bangarapet', count: 12, urgency: 0.2, resolved: 10, intensity: 15, topIssue: 'Sanitation', coords: { x: 80, y: 70 } },
        { id: 'R5', name: 'Srinivaspur', count: 31, urgency: 0.5, resolved: 18, intensity: 45, topIssue: 'Waste Management', coords: { x: 40, y: 20 } },
      ];
      setRegions(mockRegions);
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const getIntensityColor = (intensity: number) => {
    if (intensity > 80) return 'fill-red-500 shadow-red-500';
    if (intensity > 50) return 'fill-amber-500 shadow-amber-500';
    if (intensity > 20) return 'fill-yellow-400 shadow-yellow-400';
    return 'fill-emerald-400 shadow-emerald-400';
  };

  const getIntensityBg = (intensity: number) => {
    if (intensity > 80) return 'bg-red-500/20 text-red-500 border-red-500/20';
    if (intensity > 50) return 'bg-amber-500/20 text-amber-500 border-amber-500/20';
    return 'bg-emerald-500/20 text-emerald-500 border-emerald-500/20';
  };

  return (
    <div className="bg-white rounded-[3rem] border border-black/5 shadow-sm overflow-hidden flex flex-col h-[600px]">
      <div className="p-8 border-b border-black/5 flex items-center justify-between bg-black/[0.01]">
        <div>
          <div className="flex items-center gap-3 mb-1">
             <div className="w-2 h-2 bg-red-500 rounded-full animate-ping" />
             <h3 className="text-xl font-black">Live Complaint Heatmap</h3>
          </div>
          <p className="text-[10px] font-black opacity-30 uppercase tracking-widest">Kolar District • Real-time Territorial Density</p>
        </div>
        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-black/5 shadow-sm">
           <div className="flex items-center gap-2 px-3 border-r border-black/5">
             <span className="w-2 h-2 rounded-full bg-red-500" />
             <span className="text-[10px] font-bold opacity-50 uppercase">Critical</span>
           </div>
           <div className="flex items-center gap-2 px-3">
             <span className="w-2 h-2 rounded-full bg-emerald-500" />
             <span className="text-[10px] font-bold opacity-50 uppercase">Stable</span>
           </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row relative">
        {/* SVG Territorial Map */}
        <div className="flex-1 bg-black/[0.02] p-12 relative overflow-hidden flex items-center justify-center">
           <svg viewBox="0 0 100 100" className="w-full h-full max-w-md drop-shadow-2xl">
             {/* Abstract District Shape */}
             <path 
               d="M20,30 L50,10 L80,30 L90,60 L70,90 L30,90 L10,60 Z" 
               className="fill-white stroke-black/5 stroke-[0.5]" 
             />
             
             {/* Heat Nodes */}
             {regions.map((region) => (
               <g 
                 key={region.id} 
                 className="cursor-pointer group"
                 onClick={() => setSelectedRegion(region)}
               >
                 {/* Pulse range */}
                 {region.intensity > 80 && (
                   <circle 
                     cx={region.coords.x} 
                     cy={region.coords.y} 
                     r="4" 
                     className="fill-red-500/20 animate-ping" 
                   />
                 )}
                 
                 {/* Main Node */}
                 <circle 
                   cx={region.coords.x} 
                   cy={region.coords.y} 
                   r={2 + (region.intensity / 25)} 
                   className={cn(getIntensityColor(region.intensity), "transition-all group-hover:scale-150")}
                 />
                 
                 {/* Label */}
                 <text 
                   x={region.coords.x} 
                   y={region.coords.y + 8} 
                   textAnchor="middle" 
                   className="text-[3px] font-black uppercase tracking-tighter fill-black/30 pointer-events-none"
                 >
                   {region.name}
                 </text>
               </g>
             ))}
           </svg>

           <div className="absolute bottom-8 left-8 p-4 bg-white/80 backdrop-blur-md rounded-2xl border border-black/5 shadow-2xl">
              <div className="flex items-center gap-2 mb-2">
                 <Zap className="w-3 h-3 text-[#FF6321]" />
                 <span className="text-[10px] font-black uppercase">Density Key</span>
              </div>
              <div className="w-32 h-2 bg-gradient-to-r from-emerald-400 via-yellow-400 to-red-500 rounded-full" />
           </div>
        </div>

        {/* Info Sidebar */}
        <div className="w-full lg:w-80 bg-white border-l border-black/5 p-8 flex flex-col">
           <AnimatePresence mode="wait">
             {selectedRegion ? (
               <motion.div 
                 key={selectedRegion.id}
                 initial={{ opacity: 0, x: 20 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, x: 20 }}
                 className="space-y-8"
               >
                 <div>
                   <h4 className="text-2xl font-black tracking-tight">{selectedRegion.name}</h4>
                   <div className={cn("inline-block px-3 py-1 rounded-lg text-[10px] font-black uppercase mt-2", getIntensityBg(selectedRegion.intensity))}>
                     {selectedRegion.intensity > 80 ? 'Critical Zone' : selectedRegion.intensity > 50 ? 'Developing Spike' : 'Stable Region'}
                   </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                   <div className="p-4 bg-black/[0.02] rounded-2xl border border-black/5">
                     <p className="text-[9px] font-black uppercase opacity-30 mb-1">Active</p>
                     <p className="text-xl font-black">{selectedRegion.count}</p>
                   </div>
                   <div className="p-4 bg-black/[0.02] rounded-2xl border border-black/5">
                     <p className="text-[9px] font-black uppercase opacity-30 mb-1">Resolved</p>
                     <p className="text-xl font-black">{selectedRegion.resolved}</p>
                   </div>
                 </div>

                 <div className="space-y-4">
                   <h5 className="text-[10px] font-black uppercase opacity-30 tracking-widest">Primary Context</h5>
                   <div className="p-5 bg-[#141414] text-white rounded-[2rem] shadow-xl relative overflow-hidden">
                      <TrendingUp className="absolute -right-4 -bottom-4 w-24 h-24 text-white/5" />
                      <p className="text-sm font-bold mb-1">{selectedRegion.topIssue}</p>
                      <p className="text-[10px] font-black uppercase text-[#FF6321]">Trend Leader • {selectedRegion.intensity}% Index</p>
                   </div>
                 </div>

                 <button className="w-full py-4 bg-black text-white rounded-xl font-black text-xs hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2">
                   Deploy Local Response <ChevronRight className="w-4 h-4" />
                 </button>
               </motion.div>
             ) : (
               <div className="flex-1 flex flex-col items-center justify-center text-center opacity-30">
                 <MapIcon className="w-12 h-12 mb-4" />
                 <p className="text-sm font-bold uppercase tracking-tight">Select a node to<br/>view regional intel</p>
               </div>
             )}
           </AnimatePresence>

           <div className="mt-auto pt-8 border-t border-black/5">
              <div className="flex items-center justify-between text-[10px] font-black uppercase opacity-40 mb-4">
                <span>Cluster Efficiency</span>
                <span>88%</span>
              </div>
              <div className="w-full h-1 bg-black/5 rounded-full overflow-hidden">
                <div className="w-[88%] h-full bg-[#FF6321]" />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

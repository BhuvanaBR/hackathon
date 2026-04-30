import React, { useEffect, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { dbService } from '../services/dbService';
import { 
  TrendingUp, Users, CheckCircle, AlertTriangle, 
  Map as MapIcon, BarChart3, Target
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

const COLORS = ['#FF6321', '#141414', '#FF8B57', '#333333', '#FFB494'];

export const InsightsDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    const summary = await dbService.getAnalyticsSummary();
    setData(summary);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[#FF6321] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Scorecard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Threads', value: data.totalThreads, icon: Users, color: 'text-black' },
          { label: 'Resolution Rate', value: `${data.resolvedRate.toFixed(1)}%`, icon: Target, color: 'text-[#FF6321]' },
          { label: 'Active Issues', value: data.statusBreakdown.active || 0, icon: TrendingUp, color: 'text-blue-600' },
          { label: 'Escalated', value: data.statusBreakdown.escalated || 0, icon: AlertTriangle, color: 'text-red-600' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-black/5 rounded-xl">
                <stat.icon className={cn("w-5 h-5", stat.color)} />
              </div>
            </div>
            <p className="text-[10px] uppercase font-black tracking-widest text-black/40 mb-1">{stat.label}</p>
            <h3 className="text-2xl font-black text-black">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* recurring issues */}
        <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <BarChart3 className="w-5 h-5 text-[#FF6321]" />
            <h3 className="text-sm font-black uppercase tracking-widest">Top Recurring Issues</h3>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E5E5" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} width={100} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#FF6321" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap Placeholder (Using Pie Chart for Cluster Visualization) */}
        <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <MapIcon className="w-5 h-5 text-[#FF6321]" />
            <h3 className="text-sm font-black uppercase tracking-widest">Village Intensity (Heatmap)</h3>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.heatmapData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.heatmapData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

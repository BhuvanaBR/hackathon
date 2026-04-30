import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  ShieldAlert, 
  Users, 
  Settings, 
  LogOut, 
  ShieldCheck, 
  ChevronRight,
  User,
  Activity,
  Database,
  Globe,
  PlusCircle,
  FileText,
  BarChart3,
  Mic,
  PieChart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { AuthorityView } from './AuthorityView';
import { AdminView } from './AdminView';
import { NGOView } from './NGOView';
import { useVoiceNavigation } from '../hooks/useVoiceNavigation';

interface GovernancePortalProps {
  profile: any;
  onLogout: () => void;
  onRoleSwitch: (role: any) => void;
}

export function GovernancePortal({ profile, onLogout, onRoleSwitch }: GovernancePortalProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  const role = profile?.role || 'authority';

  // Role-based navigation items
  const navItems = useMemo(() => {
    const common = [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];

    if (role === 'admin') {
      return [
        { id: 'dashboard', label: 'System Analytics', icon: BarChart3 },
        { id: 'authorities', label: 'Authority Fleet', icon: Users },
        { id: 'routing', label: 'Routing Engine', icon: Database },
        { id: 'settings', label: 'Global Config', icon: Settings },
      ];
    }

    if (role === 'ngo') {
      return [
        { id: 'dashboard', label: 'NGO Hub', icon: Globe },
        { id: 'cases', label: 'My Advocates', icon: FileText },
        { id: 'community', label: 'Validation', icon: ShieldCheck },
        { id: 'settings', label: 'Org Settings', icon: Settings },
      ];
    }

    // Default Authority
    return [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'threads', label: 'Issue Threads', icon: PieChart },
      { id: 'analytics', label: 'Performance', icon: Activity },
      { id: 'settings', label: 'Preferences', icon: Settings },
    ];
  }, [role]);

  // Voice Navigation setup for the portal level
  const voiceCommands = useMemo(() => [
    { keywords: ['dashboard', 'overview', 'main'], action: () => setActiveTab('dashboard'), label: 'Dashboard' },
    { keywords: ['settings', 'configuration'], action: () => setActiveTab('settings'), label: 'Settings' },
    { keywords: ['switch to admin'], action: () => onRoleSwitch('admin'), label: 'Switch Role to Admin' },
    { keywords: ['switch to ngo'], action: () => onRoleSwitch('ngo'), label: 'Switch Role to NGO' },
    { keywords: ['switch to authority'], action: () => onRoleSwitch('authority'), label: 'Switch Role to Authority' },
  ], [onRoleSwitch]);

  const { isListening: isVoiceNavListening, toggleListening: toggleVoiceNav, lastCommand } = useVoiceNavigation(voiceCommands);

  return (
    <div className="flex flex-col lg:flex-row gap-10 min-h-[calc(100vh-140px)]">
      {/* Universal Side Navigation */}
      <aside className="lg:w-64 shrink-0 flex flex-col justify-between py-2">
        <div className="space-y-2">
          <div className="px-5 mb-8">
            <p className="text-[10px] uppercase font-mono font-black opacity-30 tracking-widest leading-none">
              Role: <span className="text-[#FF6321]">{role}</span>
            </p>
          </div>
          
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-5 py-4 rounded-2xl text-xs font-bold transition-all",
                  activeTab === item.id 
                    ? "bg-[#141414] text-white shadow-2xl shadow-black/20" 
                    : "text-black/60 hover:bg-black/5"
                )}
              >
                <item.icon className={cn("w-4 h-4", activeTab === item.id ? "text-[#FF6321]" : "opacity-50")} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="pt-6 mt-6 border-t border-black/5">
             <p className="px-5 text-[9px] uppercase font-mono font-black opacity-30 mb-4 tracking-widest">Voice Control</p>
             <button
                onClick={toggleVoiceNav}
                className={cn(
                  "mx-2 w-[calc(100%-16px)] flex items-center gap-3 px-4 py-3 rounded-xl text-[10px] font-black uppercase transition-all",
                  isVoiceNavListening ? "bg-[#FF6321] text-white shadow-lg animate-pulse" : "bg-black/5 text-black/60 hover:bg-black/10"
                )}
              >
                <Mic className={cn("w-3 h-3", isVoiceNavListening ? "text-white" : "text-[#FF6321]")} />
                {isVoiceNavListening ? 'Listening...' : 'Voice Nav'}
              </button>
              {isVoiceNavListening && (
                <p className="mt-2 px-6 text-[10px] text-black/40 italic">
                  {lastCommand ? `"${lastCommand}"` : "Try 'Settings'"}
                </p>
              )}
          </div>
        </div>

        <div className="pt-8 space-y-4">
           {/* Demo Role Switcher */}
           <div className="px-4 py-4 bg-black/[0.02] rounded-2xl border border-black/5 mx-2">
              <p className="text-[9px] uppercase font-mono font-black opacity-30 mb-3 text-center">Development Role Switch</p>
              <div className="flex flex-wrap gap-1 justify-center">
                 {['authority', 'admin', 'ngo'].map(r => (
                   <button 
                     key={r}
                     onClick={() => onRoleSwitch(r)}
                     className={cn(
                       "px-2 py-1 rounded-md text-[8px] font-black uppercase transition-all",
                       role === r ? "bg-[#FF6321] text-white" : "bg-white text-black/40 hover:bg-black/5 border border-black/5"
                     )}
                   >
                     {r}
                   </button>
                 ))}
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
           <motion.div
             key={role + activeTab}
             initial={{ opacity: 0, x: 20 }}
             animate={{ opacity: 1, x: 0 }}
             exit={{ opacity: 0, x: -20 }}
             transition={{ duration: 0.3 }}
           >
             {role === 'admin' ? (
               <AdminView profile={profile} />
             ) : role === 'ngo' ? (
               <NGOView profile={profile} />
             ) : (
               <AuthorityView profile={profile} />
             )}
           </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

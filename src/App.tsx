/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { dbService } from './services/dbService';
import { CitizenView } from './components/CitizenView';
import { AuthorityView } from './components/AuthorityView';
import { GovernancePortal } from './components/GovernancePortal';
import { IVRPortal } from './components/IVRPortal';
import { SeedData } from './components/SeedData';
import { UserRole } from './types';
import { Landmark, User, ShieldAlert, LogOut, Loader2, WifiOff, PhoneCall, Building2, ShieldCheck, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'resident' | 'governance' | 'ivr' | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        setConnectionError(false);
      } catch (error: any) {
        if (error.code === 'unavailable') {
          setConnectionError(true);
        }
      }
    };
    checkConnection();

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const p: any = await dbService.getProfile(u.uid);
        if (p) {
          setProfile(p);
          setActiveTab(p.role === 'citizen' ? 'resident' : 'governance');
        } else {
          // Profile handled by handleLogin for new users, 
          // but if we reload and profile is gone, create it as citizen
          const newP = await dbService.createProfile(u.uid, {
            name: u.displayName || 'Resident',
            email: u.email || '',
            role: 'citizen'
          });
          setProfile(newP);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const [loginError, setLoginError] = useState<string | null>(null);
  const [showAuthWarning, setShowAuthWarning] = useState(false);

  const handleLogin = async (asOfficial: boolean = false) => {
    setLoginError(null);
    if (asOfficial && !showAuthWarning) {
      setShowAuthWarning(true);
      return;
    }
    
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const u = result.user;
      
      const targetRole: UserRole = asOfficial ? 'authority' : 'citizen';
      const p: any = await dbService.getProfile(u.uid);
      
      if (!p) {
        const newProfile = await dbService.createProfile(u.uid, {
          name: u.displayName || 'Resident',
          email: u.email || '',
          role: targetRole
        });
        setProfile(newProfile);
      } else if (asOfficial && p.role === 'citizen') {
        // Upgrade/Switch to authority if they logged in via authority portal
        await dbService.updateProfileRole(u.uid, 'authority');
        setProfile({ ...p, role: 'authority' });
      } else {
        setProfile(p);
      }
      
      if (asOfficial) {
        setShowAuthWarning(false);
        setActiveTab('governance');
      } else {
        setActiveTab('resident');
      }
    } catch (error: any) {
      console.error("Login failed:", error);
      if (error.code === 'auth/user-cancelled' || error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        setLoginError("Login was cancelled. If you didn't close the window, try again or open the app in a new tab if popups are blocked.");
      } else if (error.code === 'auth/popup-blocked') {
        setLoginError("The login popup was blocked by your browser. Please allow popups for this site.");
      } else {
        setLoginError(`Login error: ${error.message || "An unexpected error occurred"}. Please ensure this domain is authorized.`);
      }
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#FDFCFB]">
        <Loader2 className="w-12 h-12 text-[#FF6321] animate-spin" />
        <p className="mt-4 text-[#141414] font-medium font-sans">Connecting to GramSetu...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#141414]">
      <SeedData />
      
      {connectionError && (
        <div className="bg-amber-50 border-b border-amber-100 px-4 py-2 flex items-center justify-center gap-2 text-amber-800 text-[10px] font-medium uppercase tracking-wider">
          <WifiOff className="w-3 h-3" />
          Firestore connection is unstable. Changes may not sync immediately.
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#FDFCFB]/80 backdrop-blur-md border-b border-[#141414]/10 px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-[#FF6321] flex items-center justify-center rounded-xl rotate-3">
            <Landmark className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-sans tracking-tight leading-none">GramSetu</h1>
            <p className="text-[10px] uppercase tracking-widest font-mono font-medium opacity-60">Trust Infrastructure Layer</p>
          </div>
        </div>

        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 mr-4 bg-black/10 p-1.5 rounded-2xl">
              <button 
                onClick={async () => {
                  let nextRole: UserRole = profile.role;
                  if (profile.role === 'citizen') {
                    nextRole = 'authority';
                    await dbService.updateProfileRole(user.uid, 'authority');
                  }
                  setProfile({ ...profile, role: nextRole });
                  setActiveTab('governance');
                }}
                className={cn(
                  "px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all shadow-sm flex items-center gap-2",
                  activeTab === 'governance' 
                    ? "bg-[#141414] text-white" 
                    : "text-black/40 hover:text-black/60 hover:bg-black/5"
                )}
              >
                <div className="flex -space-x-1">
                   <Building2 className="w-3 h-3 text-[#FF6321]" />
                   <Globe className="w-3 h-3 text-white/50" />
                </div>
                Governance Portal
              </button>
              <button 
                onClick={async () => {
                  // We don't automatically downgrade from authority/admin to citizen
                  // but we switch view
                  setActiveTab('resident');
                }}
                className={cn(
                  "px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all shadow-sm flex items-center gap-2",
                  activeTab === 'resident' 
                    ? "bg-[#141414] text-white" 
                    : "text-black/40 hover:text-black/60 hover:bg-black/5"
                )}
              >
                <User className="w-3 h-3" />
                Citizen Hub
              </button>
            </div>
            <div className="hidden md:block text-right">
              <p className="text-sm font-medium">{profile?.name}</p>
              <p className="text-[10px] uppercase font-mono opacity-50">{profile?.role}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-black/5 rounded-full transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <button 
            onClick={handleLogin}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-white rounded-full font-medium text-sm hover:scale-105 active:scale-95 transition-all shadow-lg"
          >
            <User className="w-4 h-4" />
            Login to Report
          </button>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'ivr' ? (
            <motion.div 
              key="ivr"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="mb-8 flex items-center justify-between">
                <button 
                  onClick={() => setActiveTab(user ? (profile?.role === 'authority' ? 'authority' : 'resident') : null)}
                  className="text-xs font-black uppercase flex items-center gap-2 hover:translate-x-[-4px] transition-transform"
                >
                  ← Back to {user ? 'Dashboard' : 'Landing'}
                </button>
              </div>
              <IVRPortal />
            </motion.div>
          ) : !user ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center py-12 md:py-24 text-center max-w-2xl mx-auto"
            >
              <div className="w-24 h-24 bg-[#FF6321]/10 rounded-full flex items-center justify-center mb-8">
                <ShieldAlert className="w-12 h-12 text-[#FF6321]" />
              </div>
              <h2 className="text-4xl md:text-6xl font-bold font-sans tracking-tight mb-6 leading-tight">
                Your Voice, <span className="text-[#FF6321]">Verified.</span>
              </h2>
              <p className="text-lg text-black/60 mb-10 leading-relaxed">
                Connect with local authorities through a secure, anonymous, and trust-backed platform. We cluster individual voices into powerful community issues.
              </p>
              
              {loginError && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm font-medium"
                >
                  {loginError}
                </motion.div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button 
                  onClick={() => handleLogin(false)}
                  className="group relative px-8 py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg overflow-hidden transition-all hover:shadow-2xl active:scale-95 w-full sm:w-auto"
                >
                  <span className="relative z-10 flex items-center justify-center gap-3">
                    Resident Hub
                    <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                      →
                    </motion.span>
                  </span>
                  <div className="absolute inset-0 bg-[#FF6321] translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </button>

                <button 
                  onClick={() => handleLogin(true)}
                  className="group px-8 py-4 bg-white text-[#141414] border-2 border-[#141414] rounded-2xl font-bold text-lg transition-all hover:bg-[#141414] hover:text-white active:scale-95 w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <ShieldAlert className="w-5 h-5 group-hover:text-[#FF6321]" />
                  Authority Portal
                </button>
              </div>

              <div className="mt-8 flex justify-center">
                <button 
                  onClick={() => setActiveTab('ivr')}
                  className="group flex items-center gap-4 px-6 py-3 bg-black/5 hover:bg-black/10 rounded-2xl transition-all"
                >
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <PhoneCall className="w-5 h-5 text-[#FF6321]" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] font-black uppercase opacity-40">Accessibility</p>
                    <p className="text-sm font-bold">Helpline (Call Simulation)</p>
                  </div>
                </button>
              </div>

              <AnimatePresence>
                {showAuthWarning && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-6"
                  >
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowAuthWarning(false)} />
                    <div className="bg-white p-10 rounded-[3rem] max-w-lg w-full relative z-10 border border-black/5 shadow-4xl text-center">
                      <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8">
                        <ShieldAlert className="w-10 h-10 text-red-600" />
                      </div>
                      <h3 className="text-2xl font-black mb-4">Authorized Access Only</h3>
                      <p className="text-black/60 mb-8 leading-relaxed">
                        You are entering the restricted Administrative Terminal. All actions within this portal are cryptographically logged and bound to your official identity.
                      </p>
                      <div className="flex flex-col gap-3">
                        <button 
                          onClick={() => {
                            setShowAuthWarning(false);
                            handleLogin(true);
                          }}
                          className="w-full py-4 bg-[#141414] text-white rounded-2xl font-black text-sm hover:bg-black transition-all"
                        >
                          Confirm Official Identity
                        </button>
                        <button 
                          onClick={() => setShowAuthWarning(false)}
                          className="w-full py-4 bg-black/5 text-black/60 rounded-2xl font-black text-sm hover:bg-black/10 transition-all"
                        >
                          Cancel Access
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              
              <div className="mt-16 grid grid-cols-3 gap-8 w-full border-t border-black/5 pt-12">
                <div>
                  <p className="text-2xl font-bold">100%</p>
                  <p className="text-xs uppercase font-mono opacity-50">Anonymous</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">AI</p>
                  <p className="text-xs uppercase font-mono opacity-50">Clustered</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">Trust</p>
                  <p className="text-xs uppercase font-mono opacity-50">Infrastructure</p>
                </div>
              </div>
            </motion.div>
          ) : !profile ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center p-12"
            >
              <Loader2 className="w-8 h-8 text-[#FF6321] animate-spin mb-4" />
              <p className="text-sm font-medium opacity-50">Syncing profile...</p>
            </motion.div>
          ) : activeTab === 'governance' ? (
            <GovernancePortal 
              profile={profile} 
              onLogout={handleLogout} 
              onRoleSwitch={async (newRole) => {
                const updated = { ...profile, role: newRole as any };
                setProfile(updated);
                await dbService.updateProfileRole(user.uid, newRole as any);
              }} 
            />
          ) : (
            <CitizenView profile={profile} />
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-black/5 py-8 px-4 text-center">
        <p className="text-[10px] uppercase font-mono opacity-40">© 2026 GramSetu • Building Trust in Rural Governance</p>
      </footer>
    </div>
  );
}

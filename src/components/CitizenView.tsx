import React, { useState, useEffect, useRef, useMemo } from 'react';
import { dbService } from '../services/dbService';
import { aiService } from '../services/aiService';
import { useVoiceNavigation } from '../hooks/useVoiceNavigation';
import { 
  Mic, 
  Send, 
  Image as ImageIcon, 
  Video, 
  Shield, 
  Users, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  MessageSquare,
  Volume2,
  Trash2,
  ThumbsUp,
  Loader2,
  Copy,
  Landmark,
  UserCheck,
  ShieldCheck,
  Globe,
  UserPlus,
  Flame,
  TrendingUp,
  Search,
  Activity,
  Zap,
  Eye,
  Speech,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { DigitalReceipt } from './DigitalReceipt';

interface CitizenViewProps {
  profile: any;
}

export function CitizenView({ profile }: CitizenViewProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [complaintText, setComplaintText] = useState('');
  const [identityPreference, setIdentityPreference] = useState<'anonymous' | 'pseudonymous' | 'public'>('anonymous');
  const [submitting, setSubmitting] = useState(false);
  const [lastToken, setLastToken] = useState<string | null>(null);
  const [showIdentityStep, setShowIdentityStep] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  const [selectedVillage, setSelectedVillage] = useState('Nanjangud');
  const [transcription, setTranscription] = useState<{ 
    original: string, 
    translation: string,
    language?: string,
    sentiment?: string,
    urgency?: boolean
  } | null>(null);
  const [myComplaints, setMyComplaints] = useState<any[]>([]);
  const [allThreads, setAllThreads] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'report' | 'track' | 'explore'>('report');
  const [selectedComplaint, setSelectedComplaint] = useState<any | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Voice Navigation setup
  const voiceCommands = useMemo(() => [
    { keywords: ['report', 'varadi', 'shikayathu', 'submit'], action: () => setActiveTab('report'), label: 'Report' },
    { keywords: ['track', 'status', 'mine', 'tracking', 'token'], action: () => setActiveTab('track'), label: 'Track' },
    { keywords: ['explore', 'community', 'prapancha', 'village', 'others'], action: () => setActiveTab('explore'), label: 'Explore' }
  ], []);

  const { isListening: isVoiceNavListening, toggleListening: toggleVoiceNav, lastCommand } = useVoiceNavigation(voiceCommands);

  // Filtering states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month'>('all');

  const speakStatus = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };
  
  // Audio recording refs
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  useEffect(() => {
    loadData();
  }, [profile.uid]);

  const loadData = async () => {
    const [complaints, threads] = await Promise.all([
      dbService.getComplaints({ userId: profile.uid }),
      dbService.getThreads()
    ]);
    setMyComplaints(complaints || []);
    setAllThreads(threads || []);
  };

  const [recordingError, setRecordingError] = useState<string | null>(null);

  const startRecording = async () => {
    setRecordingError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (event) => {
        audioChunks.current.push(event.data);
      };

      mediaRecorder.current.onstop = async () => {
        setTranscribing(true);
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          // Process with AI
          const result = await aiService.transcribeAudio(base64Audio, selectedLanguage);
          if (result) {
            setTranscription({
              original: result.transcription,
              translation: result.translation,
              language: result.language,
              sentiment: result.detected_sentiment,
              urgency: result.urgency_marker
            });
            setComplaintText(result.translation || result.transcription);
          } else {
            setRecordingError("Transcription failed. Please try typing your issue.");
          }
          setTranscribing(false);
        };
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Recording error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setRecordingError("Microphone access denied. If you are using the preview, try opening the app in a new tab.");
      } else {
        setRecordingError("Could not access microphone. Please check your device settings.");
      }
    }
  };

  const stopRecording = () => {
    mediaRecorder.current?.stop();
    setIsRecording(false);
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['audio/wav', 'audio/mpeg', 'audio/mp3', 'audio/x-wav'].includes(file.type)) {
      setRecordingError("Please upload a WAV or MP3 audio file.");
      return;
    }

    setTranscribing(true);
    setRecordingError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const result = await aiService.transcribeAudio(base64Audio, selectedLanguage);
        if (result) {
          setTranscription({
            original: result.transcription,
            translation: result.translation,
            language: result.language,
            sentiment: result.detected_sentiment,
            urgency: result.urgency_marker
          });
          setComplaintText(result.translation || result.transcription);
        } else {
          setRecordingError("Transcription failed. Please try typing your issue.");
        }
        setTranscribing(false);
      };
    } catch (error) {
      console.error("Audio upload/transcription failed:", error);
      setRecordingError("Failed to transcribe audio. Please check your connection and try again.");
      setTranscribing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintText.trim()) return;

    setSubmitting(true);
    try {
      const analysis = await aiService.summarizeComplaint(complaintText);
      const result = await dbService.submitComplaint({
        userId: profile.uid,
        proxyId: profile.proxyId, // Use Proxy ID for authorities
        text: complaintText,
        identityPreference,
        category: analysis?.category || 'General',
        urgency: transcription?.urgency ? 'High' : (analysis?.urgency || 'Medium'),
        status: 'submitted',
        location: { district: 'Mysuru', village: selectedVillage } 
      });
      
      if (result) {
        setLastToken(result.token);
      }
      
      setComplaintText('');
      setTranscription(null);
      setShowIdentityStep(false);
      await loadData();
    } catch (err) {
      console.error("Submission error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisclose = async () => {
    if (!selectedComplaint) return;
    const ok = window.confirm("Are you sure? This will reveal your real name and contact to the investigating officer for this specific complaint only.");
    if (!ok) return;
    
    await dbService.discloseIdentity(selectedComplaint.id, profile);
    setSelectedComplaint((prev: any) => ({ ...prev, isIdentityDisclosed: true }));
    await loadData();
  };

  const LANGUAGES = [
    { code: 'auto', label: 'Auto Detect' },
    { code: 'en', label: 'English' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'ta', label: 'தமிழ்' },
    { code: 'te', label: 'తెలుగు' },
    { code: 'ml', label: 'മലയാളം' },
    { code: 'mr', label: 'मराठी' },
  ];

  const categories = Array.from(new Set(myComplaints.map(c => c.category))).filter(Boolean);

  const filteredComplaints = myComplaints.filter(complaint => {
    const matchesSearch = searchTerm === '' || 
      complaint.complaintToken?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      complaint.text?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || complaint.status === filterStatus;
    const matchesCategory = filterCategory === 'all' || complaint.category === filterCategory;
    
    let matchesDate = true;
    if (dateRange !== 'all' && complaint.createdAt) {
      const date = complaint.createdAt.toDate();
      const now = new Date();
      if (dateRange === 'today') {
        matchesDate = date.toDateString() === now.toDateString();
      } else if (dateRange === 'week') {
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        matchesDate = date >= oneWeekAgo;
      } else if (dateRange === 'month') {
        const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        matchesDate = date >= oneMonthAgo;
      }
    }

    return matchesSearch && matchesStatus && matchesCategory && matchesDate;
  });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Navigation Rail */}
      <div className="flex gap-4 border-b border-black/5 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'report', label: 'Report Issue', icon: Mic },
          { id: 'track', label: 'My Reports', icon: Clock },
          { id: 'explore', label: 'Community', icon: Users },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
              activeTab === tab.id 
                ? "bg-[#FF6321] text-white shadow-lg lg:scale-105" 
                : "text-black/60 hover:bg-black/5"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Voice Navigation Control */}
      <div className="flex items-center gap-3 bg-black/5 p-3 rounded-2xl border border-black/5">
        <button
          onClick={toggleVoiceNav}
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-sm",
            isVoiceNavListening ? "bg-[#FF6321] text-white animate-pulse" : "bg-white text-black/40 hover:text-black/60"
          )}
        >
          <Speech className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <p className="text-[10px] font-black uppercase tracking-widest text-black/40">Voice Navigation</p>
          <p className="text-xs text-black/60">
            {isVoiceNavListening ? (lastCommand ? `Detected: "${lastCommand}"` : "Listening for 'Report', 'Track', or 'Explore'...") : "Click icon to navigate using voice commands"}
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'report' && (
          <motion.div 
            key="report"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="max-w-xl mx-auto"
          >
            <div className="bg-white rounded-[2rem] p-8 shadow-2xl border border-black/5 relative overflow-hidden">
              {/* Background Accent */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#FF6321]/5 rounded-bl-[100px] -z-10" />
              
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-[#FF6321] rounded-2xl flex items-center justify-center shadow-lg transform -rotate-6">
                  <MessageSquare className="text-white w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-sans">Voice Your Concern</h3>
                  <p className="text-sm text-black/50">Select language and speak naturally</p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {lastToken ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-8"
                  >
                    <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-green-500/20">
                      <CheckCircle2 className="w-10 h-10 text-white" />
                    </div>
                    <h4 className="text-2xl font-bold mb-2">Report Secured</h4>
                    <p className="text-sm text-black/50 mb-8">Your identity is protected and not shared with officials.</p>
                    
                    <div className="bg-black/5 rounded-2xl p-6 border border-[#FF6321]/20 mb-8 relative group">
                      <p className="text-[10px] uppercase font-mono mb-2 opacity-50">Secure Complaint Token</p>
                      <p className="text-lg font-bold font-mono text-[#FF6321] tracking-tight">{lastToken}</p>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(lastToken);
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setLastToken(null);
                        setActiveTab('track');
                      }}
                      className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold"
                    >
                      Track Progress
                    </button>
                  </motion.div>
                ) : showIdentityStep ? (
                  <motion.div
                    key="identity"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <div className="mb-6">
                      <h4 className="text-xl font-bold mb-1">Identity Preference</h4>
                      <p className="text-sm text-black/50">Choose how you want to be seen by the system.</p>
                    </div>

                    <div className="grid gap-4">
                      {[
                        { id: 'anonymous', label: 'Anonymous', desc: 'No personal details shared. Maximum safety.', icon: ShieldCheck, color: 'text-green-500 bg-green-500/10' },
                        { id: 'pseudonymous', label: 'Pseudonymous', desc: 'Use a system-generated handle.', icon: UserCheck, color: 'text-blue-500 bg-blue-500/10' },
                        { id: 'public', label: 'Public', desc: 'Your profile name is visible.', icon: Globe, color: 'text-orange-500 bg-orange-500/10' },
                      ].map((pref) => (
                        <button
                          key={pref.id}
                          type="button"
                          onClick={() => setIdentityPreference(pref.id as any)}
                          className={cn(
                            "flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left",
                            identityPreference === pref.id 
                              ? "border-[#FF6321] bg-[#FF6321]/5 shadow-md" 
                              : "border-black/5 hover:border-black/10"
                          )}
                        >
                          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", pref.color)}>
                            <pref.icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold">{pref.label}</p>
                            <p className="text-[10px] opacity-60 leading-tight">{pref.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="p-4 bg-black/5 rounded-2xl text-[10px] font-medium leading-relaxed text-black/60 flex gap-3">
                      <Shield className="w-4 h-4 shrink-0 text-[#FF6321]" />
                      Trust and Safety: Your real identity is NEVER shared with local officials. Only the grievance and its location are relayed for action.
                    </div>

                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => setShowIdentityStep(false)}
                        className="flex-1 py-4 bg-black/5 rounded-2xl font-bold text-sm"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex-[2] py-4 bg-[#FF6321] text-white rounded-2xl font-bold shadow-lg shadow-[#FF6321]/20 flex items-center justify-center gap-2 transition-all active:scale-95"
                      >
                        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Submit Report <Send className="w-4 h-4" /></>}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-6"
                  >
                    {/* Language Scroll Bar */}
                    <div className="mb-6">
                      <p className="text-[10px] uppercase font-mono mb-2 opacity-50 flex items-center gap-2">
                        <Volume2 className="w-3 h-3" />
                        Speaking Language
                      </p>
                      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                        {LANGUAGES.map((lang) => (
                          <button
                            key={lang.code}
                            type="button"
                            onClick={() => setSelectedLanguage(lang.code)}
                            className={cn(
                              "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border",
                              selectedLanguage === lang.code
                                ? "bg-[#141414] text-white border-[#141414] shadow-md"
                                : "bg-white text-black/60 border-black/5 hover:border-black/20"
                            )}
                          >
                            {lang.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative group">
                      <textarea
                        value={complaintText}
                        onChange={(e) => setComplaintText(e.target.value)}
                        placeholder="Describe the issue... (e.g., 'Broken water pipe near the main square')"
                        className="w-full h-40 bg-black/5 rounded-2xl p-6 text-lg font-sans border-0 focus:ring-4 focus:ring-[#FF6321]/20 resize-none transition-all placeholder:text-black/30"
                      />
                      
                      {recordingError && (
                        <div className="absolute top-2 left-6 right-16 text-[10px] text-red-500 font-medium bg-red-50 px-2 py-1 rounded">
                          {recordingError}
                        </div>
                      )}

                      {transcribing && (
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center z-20">
                          <Loader2 className="w-8 h-8 text-[#FF6321] animate-spin mb-2" />
                          <p className="text-xs font-black uppercase tracking-widest text-black/40">Transcribing Audio...</p>
                        </div>
                      )}

                      {transcription && !transcribing && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 p-4 bg-[#FF6321]/5 rounded-2xl border border-[#FF6321]/10 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-black uppercase tracking-widest text-[#FF6321]">AI Voice Analysis</p>
                            <Zap className="w-3 h-3 text-[#FF6321]" />
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <p className="text-[10px] opacity-40 uppercase font-mono">Language</p>
                              <p className="text-xs font-bold text-black/80">{transcription.language || 'Detected'}</p>
                            </div>
                            <div>
                              <p className="text-[10px] opacity-40 uppercase font-mono">Sentiment</p>
                              <p className="text-xs font-bold text-black/80">{transcription.sentiment || 'Neutral'}</p>
                            </div>
                            <div>
                              <p className="text-[10px] opacity-40 uppercase font-mono">Priority</p>
                              <p className={cn("text-xs font-bold", transcription.urgency ? "text-red-500" : "text-green-500")}>
                                {transcription.urgency ? 'URGENT' : 'Standard'}
                              </p>
                            </div>
                          </div>
                          {transcription.original && transcription.original !== transcription.translation && (
                            <div className="pt-2 border-t border-black/5">
                              <p className="text-[9px] opacity-40 font-mono mb-1 leading-none uppercase">Literal Transcript</p>
                              <p className="text-[10px] font-medium text-black/60 italic leading-tight">"{transcription.original}"</p>
                            </div>
                          )}
                        </motion.div>
                      )}

                      <div className="absolute bottom-4 right-4 flex gap-2">
                        <button
                          type="button"
                          onMouseDown={startRecording}
                          onMouseUp={stopRecording}
                          onTouchStart={startRecording}
                          onTouchEnd={stopRecording}
                          className={cn(
                            "w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-xl",
                            isRecording 
                              ? "bg-red-500 scale-125 animate-pulse" 
                              : "bg-[#FF6321] hover:scale-110 active:scale-95"
                          )}
                        >
                          <Mic className={cn("w-6 h-6 text-white", isRecording && "fill-white")} />
                        </button>
                      </div>
                    </div>

                    {transcription && transcription.original !== transcription.translation && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-black/5 rounded-2xl border border-black/5"
                      >
                        <p className="text-[10px] uppercase font-mono mb-2 opacity-50">Original Transcription</p>
                        <p className="text-sm italic text-black/70">{transcription.original}</p>
                        <div className="mt-2 text-[10px] text-[#FF6321] font-bold flex items-center gap-1">
                          <ArrowRight className="w-3 h-3" />
                          Translated to English above
                        </div>
                      </motion.div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      <div className="w-full">
                        <p className="text-[10px] uppercase font-mono mb-2 opacity-50 flex items-center gap-2">
                          <Landmark className="w-3 h-3" />
                          Village/Ward Location
                        </p>
                        <select 
                          value={selectedVillage}
                          onChange={(e) => setSelectedVillage(e.target.value)}
                          className="w-full bg-black/5 border-0 rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-[#FF6321]/20 appearance-none"
                        >
                          {['Nanjangud', 'Hunsur', 'T. Narasipura', 'Periyapatna', 'Saraguru'].map(v => (
                            <option key={v} value={v}>{v} Rural</option>
                          ))}
                        </select>
                      </div>
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        accept="audio/wav,audio/mpeg,audio/mp3"
                        onChange={handleAudioUpload}
                        className="hidden"
                      />
                      <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 bg-black/5 rounded-xl text-xs font-medium hover:bg-black/10 transition-colors"
                      >
                        <Volume2 className="w-3 h-3 text-[#FF6321]" />
                        Upload Audio
                      </button>
                      <button type="button" className="flex items-center gap-2 px-4 py-2 bg-black/5 rounded-xl text-xs font-medium hover:bg-black/10 transition-colors">
                        <ImageIcon className="w-3 h-3" />
                        Add Photo
                      </button>
                      <button type="button" className="flex items-center gap-2 px-4 py-2 bg-black/5 rounded-xl text-xs font-medium hover:bg-black/10 transition-colors">
                        <Video className="w-3 h-3" />
                        Add Video
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!complaintText.trim()}
                      onClick={() => setShowIdentityStep(true)}
                      className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-3 hover:shadow-2xl disabled:opacity-50 disabled:grayscale transition-all active:scale-95 group"
                    >
                      Next Step
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {activeTab === 'track' && (
          <motion.div 
            key="track"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <AnimatePresence mode="wait">
              {selectedComplaint ? (
                <motion.div
                  key="detail"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="max-w-xl mx-auto"
                >
                  <button 
                    onClick={() => setSelectedComplaint(null)}
                    className="mb-6 text-sm font-bold flex items-center gap-2 opacity-50 hover:opacity-100 transition-opacity"
                  >
                    ← Back to reports
                  </button>

                  <div className="bg-white rounded-[2.5rem] border border-black/5 shadow-2xl overflow-hidden">
                    <div className="bg-[#141414] p-8 text-white">
                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <p className="text-[10px] uppercase font-mono opacity-50 mb-1">Local Network Identity</p>
                          <h4 className="text-xl font-bold font-mono text-[#FF6321]">{selectedComplaint.proxyId || 'anonymous@gs'}</h4>
                        </div>
                        <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 shrink-0">
                          <p className="text-[10px] uppercase font-mono opacity-50">Status</p>
                          <p className="text-sm font-bold capitalize">{selectedComplaint.status.replace('-', ' ')}</p>
                        </div>
                      </div>
                      <p className="text-sm opacity-70 leading-relaxed italic line-clamp-2">"{selectedComplaint.text}"</p>
                      
                      <div className="bg-white/10 rounded-2xl p-4 border border-white/5 mt-6">
                        <div className="flex justify-between items-center mb-4">
                          <div>
                            <p className="text-[10px] uppercase font-mono mb-1 opacity-50">Controlled Disclosure</p>
                            <h5 className="text-xs font-bold text-white">
                              {selectedComplaint.isIdentityDisclosed ? 'Identity Disclosed' : 'Identity Masked'}
                            </h5>
                          </div>
                          <ShieldCheck className={cn("w-4 h-4", selectedComplaint.isIdentityDisclosed ? "text-green-400" : "text-[#FF6321]")} />
                        </div>
                        
                        {!selectedComplaint.isIdentityDisclosed ? (
                          <button 
                            onClick={handleDisclose}
                            className="w-full py-3 bg-[#FF6321] rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-white hover:text-[#141414] transition-all shadow-sm"
                          >
                            Reveal Identity to Authority
                          </button>
                        ) : (
                          <p className="text-[9px] text-green-400 font-bold uppercase tracking-tight">Your real details were shared with the assigned officer.</p>
                        )}
                      </div>
                    </div>

                    <div className="p-8 space-y-10 relative">
                      {/* Vertical Timeline Line */}
                      <div className="absolute left-[2.75rem] top-12 bottom-12 w-[2px] bg-black/5" />
                      
                      {[
                        { id: 'submitted', label: 'Report Logged', desc: 'Securely received by Grama Setu network.', icon: Send, time: selectedComplaint.createdAt },
                        { id: 'verified', label: 'Grievance Verified', desc: 'AI processing completed and location tagged.', icon: Eye, time: null },
                        { id: 'processing', label: 'Under Review', desc: 'Assigned to the relevant department head.', icon: Activity, time: null },
                        { id: 'resolved', label: 'Issue Resolved', desc: 'Action complete. Community notified.', icon: CheckCircle2, time: null },
                      ].map((stage, idx) => {
                        const stages = ['submitted', 'verified', 'processing', 'resolved'];
                        const currentIdx = stages.indexOf(selectedComplaint.status);
                        const isDone = idx < currentIdx;
                        const isCurrent = idx === currentIdx;
                        const isFuture = idx > currentIdx;

                        return (
                          <div key={stage.id} className="space-y-6">
                            <div className="relative flex gap-8 items-start">
                              <div className={cn(
                                "relative z-10 w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-all shadow-sm",
                                isDone ? "bg-green-500 border-green-500 text-white" : 
                                isCurrent ? "bg-[#FF6321] border-[#FF6321] text-white scale-110 shadow-[#FF6321]/20 shadow-lg" : 
                                "bg-white border-black/10 text-black/20"
                              )}>
                                <stage.icon className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <h5 className={cn("font-bold transition-opacity", isFuture && "opacity-30")}>{stage.label}</h5>
                                    <p className={cn("text-xs transition-opacity mt-1", isFuture ? "opacity-20" : "opacity-50")}>{stage.desc}</p>
                                  </div>
                                  {isCurrent && (
                                    <button 
                                      onClick={() => speakStatus(`${stage.label}. ${stage.desc}`)}
                                      className="p-2 bg-black/5 rounded-lg hover:bg-black/10 transition-colors"
                                    >
                                      <Speech className="w-3 h-3 text-[#FF6321]" />
                                    </button>
                                  )}
                                </div>
                                {stage.time && (
                                  <p className="text-[10px] font-mono opacity-30 mt-2">
                                    {format(stage.time.toDate(), 'HH:mm • MMM d, yyyy')}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Proof of Action - Shown only for Resolved stage when current/done */}
                            {stage.id === 'resolved' && (isCurrent || isDone) && (
                              <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="ml-18 p-6 bg-green-50 rounded-[2rem] border border-green-100 space-y-4"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-green-600" />
                                    <span className="text-xs font-black text-green-600 uppercase tracking-tighter">Action Verified with Evidence</span>
                                  </div>
                                  <div className="bg-white px-3 py-1 rounded-full text-[8px] font-mono font-bold text-green-600 border border-green-100 uppercase">
                                    Ref: #EV-29X0
                                  </div>
                                </div>

                                {/* Evidence Media */}
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="aspect-[4/3] bg-white rounded-2xl border border-green-100 flex items-center justify-center relative group overflow-hidden">
                                     <Camera className="w-6 h-6 text-green-200 group-hover:scale-110 transition-transform" />
                                     <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                     <div className="absolute bottom-2 left-2 text-[8px] font-bold text-white bg-black/20 px-1.5 py-0.5 rounded backdrop-blur-sm">BEFORE</div>
                                  </div>
                                  <div className="aspect-[4/3] bg-white rounded-2xl border border-green-100 flex items-center justify-center relative group overflow-hidden">
                                     <CheckCircle2 className="w-6 h-6 text-green-500 group-hover:scale-110 transition-transform" />
                                     <div className="absolute inset-0 bg-gradient-to-t from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                     <div className="absolute bottom-2 left-2 text-[8px] font-bold text-white bg-green-500 px-1.5 py-0.5 rounded">RESOLVED</div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 p-3 bg-white/50 rounded-xl border border-white">
                                  <Mic className="w-4 h-4 text-green-600" />
                                  <div className="flex-1 space-y-1">
                                    <div className="h-1 bg-green-100 rounded-full w-full" />
                                    <p className="text-[8px] font-bold opacity-40 uppercase">Audio Log: Resolution Confirmation</p>
                                  </div>
                                </div>

                                <p className="text-[10px] text-green-700/60 leading-relaxed font-sans">
                                  Proof verified by Local Authority Council. Resolution timestamped and cryptographically signed to ensure authenticity.
                                </p>
                              </motion.div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Tamper-Proof Audit Receipt Section */}
                    <div className="p-8 border-t border-black/5 bg-black/[0.01]">
                      <DigitalReceipt 
                        complaintId={selectedComplaint.id} 
                        complaintToken={selectedComplaint.complaintToken} 
                      />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="max-w-3xl mx-auto space-y-8">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                      <h3 className="text-3xl font-bold font-sans tracking-tight">Report Tracking</h3>
                      <p className="text-black/50 text-sm">Real-time transparency for your concerns.</p>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-30" />
                      <input 
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by token or issue..." 
                        className="bg-white border border-black/5 rounded-[1.5rem] pl-12 pr-6 py-4 text-sm focus:ring-4 focus:ring-[#FF6321]/10 transition-all w-full md:w-80 shadow-sm"
                      />
                    </div>
                  </div>

                  {/* Enhanced Filters */}
                  <div className="flex flex-wrap gap-4 bg-black/5 p-4 rounded-[2rem] border border-black/5">
                    <div className="space-y-1.5 flex-1 min-w-[140px]">
                      <label className="text-[10px] uppercase font-mono font-bold opacity-40 ml-2">Status</label>
                      <select 
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="w-full bg-white border-0 rounded-xl px-4 py-2 text-xs font-bold shadow-sm focus:ring-2 focus:ring-[#FF6321]/20 appearance-none"
                      >
                        <option value="all">All Statuses</option>
                        <option value="submitted">Submitted</option>
                        <option value="verified">Verified</option>
                        <option value="processing">Processing</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-[140px]">
                      <label className="text-[10px] uppercase font-mono font-bold opacity-40 ml-2">Category</label>
                      <select 
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="w-full bg-white border-0 rounded-xl px-4 py-2 text-xs font-bold shadow-sm focus:ring-2 focus:ring-[#FF6321]/20 appearance-none"
                      >
                        <option value="all">All Categories</option>
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-[140px]">
                      <label className="text-[10px] uppercase font-mono font-bold opacity-40 ml-2">Date Range</label>
                      <div className="flex gap-1 bg-white p-1 rounded-xl shadow-sm">
                        {[
                          { id: 'all', label: 'All' },
                          { id: 'today', label: 'Today' },
                          { id: 'week', label: 'Week' },
                          { id: 'month', label: 'Month' },
                        ].map((range) => (
                          <button
                            key={range.id}
                            onClick={() => setDateRange(range.id as any)}
                            className={cn(
                              "flex-1 py-1 rounded-lg text-[10px] font-bold transition-all",
                              dateRange === range.id 
                                ? "bg-[#141414] text-white" 
                                : "text-black/40 hover:bg-black/5"
                            )}
                          >
                            {range.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(filterStatus !== 'all' || filterCategory !== 'all' || dateRange !== 'all' || searchTerm !== '') && (
                      <div className="flex items-end">
                        <button 
                          onClick={() => {
                            setFilterStatus('all');
                            setFilterCategory('all');
                            setDateRange('all');
                            setSearchTerm('');
                          }}
                          className="px-4 py-2 text-[10px] font-black uppercase text-[#FF6321] hover:bg-[#FF6321]/10 rounded-xl transition-all"
                        >
                          Clear Filters
                        </button>
                      </div>
                    )}
                  </div>

                  {filteredComplaints.length === 0 ? (
                    <div className="text-center py-20 bg-black/[0.02] rounded-[3rem] border-2 border-dashed border-black/5 animate-in fade-in zoom-in duration-500">
                      <Clock className="w-16 h-16 text-black/10 mx-auto mb-4" />
                      <h4 className="text-xl font-bold opacity-60">
                        {myComplaints.length === 0 ? "No reports found" : "No matching reports"}
                      </h4>
                      <p className="text-black/30 text-sm max-w-xs mx-auto">
                        {myComplaints.length === 0 
                          ? "Your reports will show up here as soon as you record them."
                          : "Try adjusting your filters or search terms."}
                      </p>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      {filteredComplaints.map((complaint, idx) => (
                        <motion.div 
                          key={complaint.id} 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          onClick={() => setSelectedComplaint(complaint)}
                          className="bg-white p-8 rounded-[2.5rem] border border-black/5 shadow-sm hover:shadow-2xl transition-all group cursor-pointer relative overflow-hidden"
                        >
                          <div className={cn(
                            "absolute top-0 right-0 px-5 py-2 rounded-bl-2xl text-[10px] font-mono uppercase tracking-widest font-bold",
                            complaint.status === 'resolved' ? "bg-green-50 text-green-600" : "bg-[#FF6321]/5 text-[#FF6321]"
                          )}>
                            {complaint.status.replace('-', ' ')}
                          </div>
                          
                          <div className="flex items-start gap-4 mb-6">
                            <div className="w-14 h-14 bg-black/5 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-[#FF6321] group-hover:text-white transition-all transform group-hover:rotate-6">
                              <Zap className="w-7 h-7" />
                            </div>
                            <div className="flex-1 pr-8">
                              <p className="text-[10px] font-mono opacity-40 mb-1 font-bold">
                                {complaint.complaintToken || 'TKN-PREVIEW'}
                              </p>
                              <h5 className="font-bold text-lg line-clamp-1 leading-tight group-hover:text-[#FF6321] transition-colors">{complaint.text}</h5>
                              <p className="text-[10px] text-black/30 mt-1 uppercase font-bold tracking-tight">
                                {complaint.createdAt ? format(complaint.createdAt.toDate(), 'MMM d • h:mm a') : 'Just now'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="h-2 flex-1 bg-black/5 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${(['submitted', 'verified', 'processing', 'resolved'].indexOf(complaint.status) / 3) * 100}%` }}
                                className="h-full bg-[#141414] rounded-full transition-all duration-1000" 
                              />
                            </div>
                            <span className="text-[10px] font-mono font-bold opacity-40 shrink-0">
                              {Math.round((['submitted', 'verified', 'processing', 'resolved'].indexOf(complaint.status) / 3) * 100)}%
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {activeTab === 'explore' && (
          <motion.div 
            key="explore"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-3xl font-bold font-sans tracking-tight">Community Movements</h3>
                <p className="text-black/50 text-sm">Grievances gaining momentum and collective action.</p>
              </div>
              <div className="flex items-center gap-2 bg-black/5 p-1 rounded-2xl w-fit">
                <button className="px-4 py-2 bg-white rounded-xl text-xs font-bold shadow-sm">Trending</button>
                <button className="px-4 py-2 text-xs font-bold text-black/40">Recent</button>
                <button className="px-4 py-2 text-xs font-bold text-black/40">Resolved</button>
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8">
              {allThreads.map((thread) => (
                <motion.div 
                  key={thread.id} 
                  whileHover={{ y: -8 }}
                  className="bg-white rounded-[2.5rem] border border-black/5 overflow-hidden shadow-sm hover:shadow-2xl transition-all group flex flex-col"
                >
                  <div className="p-8 flex-1">
                    <div className="flex items-center justify-between mb-6">
                      <div className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1",
                        thread.urgencyScore > 80 ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                      )}>
                        {thread.urgencyScore > 80 ? <Flame className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {thread.urgencyScore > 80 ? 'High Urgency' : 'Standard'}
                      </div>
                      <div className="text-[10px] uppercase font-mono opacity-40 font-bold">{thread.category}</div>
                    </div>

                    <h4 className="text-xl font-bold mb-3 font-sans group-hover:text-[#FF6321] transition-colors leading-tight">
                      {thread.title}
                    </h4>
                    
                    <p className="text-black/50 text-sm mb-6 leading-relaxed line-clamp-3">
                      {thread.summary}
                    </p>

                    <div className="grid grid-cols-2 gap-4 mb-8">
                      <div className="bg-black/[0.02] p-4 rounded-3xl border border-black/5">
                        <p className="text-[10px] uppercase font-mono opacity-40 mb-1">Affected Users</p>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#FF6321]" />
                          <span className="text-xl font-bold">{thread.memberCount || 0}</span>
                        </div>
                      </div>
                      <div className="bg-black/[0.02] p-4 rounded-3xl border border-black/5">
                        <p className="text-[10px] uppercase font-mono opacity-40 mb-1">Supporters</p>
                        <div className="flex items-center gap-2">
                          <ThumbsUp className="w-4 h-4 text-[#FF6321]" />
                          <span className="text-xl font-bold">{thread.supportCount || 0}</span>
                        </div>
                      </div>
                    </div>

                    {/* Confidence Meter */}
                    <div className="space-y-2 mb-2">
                      <div className="flex justify-between items-center text-[10px] font-mono uppercase font-bold opacity-40">
                        <span>Confidence Score</span>
                        <span>{thread.confidenceScore || 0}%</span>
                      </div>
                      <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${thread.confidenceScore || 0}%` }}
                          className={cn(
                            "h-full rounded-full transition-all duration-1000",
                            (thread.confidenceScore || 0) > 70 ? "bg-green-500" : (thread.confidenceScore || 0) > 40 ? "bg-amber-500" : "bg-red-500"
                          )}
                        />
                      </div>
                      <p className="text-[9px] text-black/40 italic">Calculated based on evidence, support, and community size.</p>
                    </div>
                  </div>

                  <div className="p-8 pt-0 flex gap-3">
                    <button 
                      onClick={() => {
                        dbService.joinThread(thread.id).then(() => loadData());
                      }}
                      className="flex-1 flex items-center justify-center gap-2 py-4 bg-[#FF6321] text-white rounded-2xl font-bold text-sm shadow-lg shadow-[#FF6321]/20 hover:scale-[1.02] active:scale-95 transition-all"
                    >
                      <UserPlus className="w-4 h-4" />
                      Join Issue
                    </button>
                    <button 
                      onClick={() => {
                        dbService.supportThread(thread.id).then(() => loadData());
                      }}
                      className="px-6 flex items-center justify-center bg-black text-white rounded-2xl hover:bg-[#141414] transition-all active:scale-95"
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            {allThreads.length === 0 && (
              <div className="text-center py-20 bg-black/5 rounded-[3rem] border-2 border-dashed border-black/10">
                <TrendingUp className="w-12 h-12 text-black/20 mx-auto mb-4" />
                <h4 className="text-xl font-bold">No issues trending yet</h4>
                <p className="text-black/40 text-sm max-w-xs mx-auto">Individual reports will be clustered here once community momentum builds.</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

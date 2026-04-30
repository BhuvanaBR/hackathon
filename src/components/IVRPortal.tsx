import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, PhoneOff, Mic, Hash, Volume2, MessageSquare, Play, Pause, RefreshCcw, ShieldCheck, PhoneCall } from 'lucide-react';
import { cn } from '../lib/utils';
import { dbService } from '../services/dbService';
import { aiService } from '../services/aiService';

export function IVRPortal() {
  const [callState, setCallState] = useState<'idle' | 'calling' | 'connected' | 'menu' | 'village' | 'recording' | 'feedback' | 'finished'>('idle');
  const [activePrompt, setActivePrompt] = useState<string>("");
  const [transcription, setTranscription] = useState<string>("");
  const [digitBuffer, setDigitBuffer] = useState<string>("");
  const [selectedVillageIVR, setSelectedVillageIVR] = useState<string>("Nanjangud");
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [isLiveRecording, setIsLiveRecording] = useState(false);
  const [isProcessingLive, setIsProcessingLive] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (callState === 'connected' || callState === 'menu' || callState === 'recording' || isLiveRecording) {
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      if (!isLiveRecording) setSeconds(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [callState]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startCall = () => {
    setCallState('calling');
    setTimeout(() => {
      setCallState('connected');
      playPrompt("Welcome to GramSetu Helpline. For English, press 1. हिंदी के लिए 2 दबाएं।");
    }, 2000);
  };

  const endCall = () => {
    setCallState('idle');
    setActivePrompt("");
    setTranscription("");
    setDigitBuffer("");
  };

  const playPrompt = (text: string) => {
    setActivePrompt(text);
    const synthesis = window.speechSynthesis;
    if (synthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      synthesis.speak(utterance);
    }
  };

  const handleKeyPress = (digit: string) => {
    if (callState === 'idle') return;
    
    setDigitBuffer(prev => prev + digit);
    
    if (callState === 'connected') {
      if (digit === '1' || digit === '2') {
        setCallState('menu');
        playPrompt("Main Menu. Press 1 to report a new issue. Press 2 to check status. Press 3 to provide platform feedback.");
      }
    } else if (callState === 'menu') {
      if (digit === '1') {
        setCallState('village');
        playPrompt("Location selection for Mysuru Rural. Press 1 for Nanjangud, 2 for Hunsur, 3 for T. Narasipura, 4 for Periyapatna.");
      } else if (digit === '2') {
        playPrompt("Feature coming soon. Please enter your tracking token followed by hash.");
      } else if (digit === '3') {
        setCallState('feedback');
        playPrompt("Feedback Menu. Please rate your experience using your keypad. Press 1 for Poor, range up to 5 for Excellent.");
      }
    } else if (callState === 'village') {
      const villages: {[key: string]: string} = { '1': 'Nanjangud', '2': 'Hunsur', '3': 'T. Narasipura', '4': 'Periyapatna' };
      if (villages[digit]) {
        setSelectedVillageIVR(villages[digit]);
        setCallState('recording');
        playPrompt(`Location set to ${villages[digit]} Rural. Please describe your issue after the beep. Press hash when finished.`);
      }
    } else if (callState === 'feedback') {
      const rating = parseInt(digit);
      if (rating >= 1 && rating <= 5) {
        dbService.submitFeedback({ rating, source: 'IVR', category: 'Satisfaction' });
        playPrompt("Thank you for your feedback. We are committed to improvement. Goodbye.");
        setCallState('finished');
      }
    }
  };

  const startLiveRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          await handleLiveUpload(base64Audio);
          if (callState === 'recording') {
            setCallState('finished');
          }
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsLiveRecording(true);
      setSeconds(0);

      // Auto-stop after 60 seconds
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          stopLiveRecording();
        }
      }, 60000);
    } catch (err) {
      console.error("Mic access denied:", err);
      alert("Microphone access is required for live recording.");
    }
  };

  const stopLiveRecording = () => {
    if (mediaRecorderRef.current && isLiveRecording) {
      mediaRecorderRef.current.stop();
      setIsLiveRecording(false);
    }
  };

  const handleLiveUpload = async (base64Audio: string) => {
    setIsProcessingLive(true);
    setTranscription("Processing audio with Gemini AI...");
    try {
      // PER SKILL: Call Gemini API from the frontend
      console.log("[IVR PORTAL] Transcribing live audio on client...");
      const tResults = await aiService.transcribeAudio(base64Audio, "Hindi, Kannada, English");
      
      if (!tResults) {
        throw new Error("AI Transcription failed");
      }

      const text = tResults.translation || tResults.transcription;
      setTranscription(text);
      
      // Get AI analysis on client too
      const analysis = await aiService.summarizeComplaint(text);

      const response = await fetch('/api/ivr/save-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text, 
          from: 'Live-Portal-User',
          analysis: analysis || { summary: text.substring(0, 50), category: 'General', urgency: 'Medium' }
        })
      });
      
      const data = await response.json();
      if (data.success) {
        setGeneratedToken(data.token);
        playPrompt(`Recording processed. Your token is ${data.token.split('').join(' ')}.`);
      }
    } catch (err) {
      console.error("Live processing failed:", err);
      setTranscription("Error: AI processing failed. Please try again.");
    } finally {
      setIsProcessingLive(false);
    }
  };

  const submitVoiceReport = async () => {
    if (!transcription) return;
    
    const token = Math.random().toString(36).substring(2, 6).toUpperCase();
    setGeneratedToken(token);
    
    // AI Analysis
    const analysis = await aiService.summarizeComplaint(transcription);
    
    // Simulate DB entry
    await dbService.submitComplaint({
      userId: 'ivr-system',
      text: transcription,
      summary: analysis?.summary || transcription,
      identityPreference: 'anonymous',
      category: analysis?.category || 'Helpline',
      urgency: analysis?.urgency || 'Medium',
      location: { district: 'Mysuru', village: selectedVillageIVR },
      source: 'IVR',
      audioUrl: 'mock_ivr_audio.mp3' // Placeholder to trigger playback UI
    });

    playPrompt(`Thank you. Your report has been registered. Your tracking token is ${token.split('').join(' ')}. You can hang up now.`);
    setCallState('finished');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-12 items-start max-w-6xl mx-auto p-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
      
      {/* Visual Phone Simulation */}
      <div className="w-full lg:w-[400px] flex-shrink-0">
        <div className="relative bg-[#141414] rounded-[3.5rem] p-4 shadow-2xl border-[8px] border-black overflow-hidden aspect-[9/19]">
          {/* Screen Content */}
          <div className="h-full bg-white rounded-[2.5rem] flex flex-col overflow-hidden relative">
            
            {/* Status Bar */}
            <div className="h-10 flex items-center justify-between px-8 pt-4">
              <span className="text-[10px] font-black">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <div className="flex gap-1">
                <div className="w-3 h-1 bg-black/20 rounded-full" />
                <div className="w-3 h-1 bg-black/20 rounded-full" />
                <div className="w-3 h-1 bg-black rounded-full" />
              </div>
            </div>

            <div className={cn(
              "flex-1 flex flex-col items-center justify-center p-8 text-center transition-colors duration-700 relative overflow-hidden",
              callState === 'calling' && "bg-[#FF6321]/5",
              callState === 'recording' && "bg-red-50/50",
              callState === 'finished' && "bg-green-50/50"
            )}>
              {/* Radar Rings Effect */}
              {(callState === 'connected' || callState === 'recording' || callState === 'menu') && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  {[1, 2, 3].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0.5, opacity: 0.5 }}
                      animate={{ scale: 2.5, opacity: 0 }}
                      transition={{ 
                        duration: 3, 
                        repeat: Infinity, 
                        delay: i * 1,
                        ease: "easeOut"
                      }}
                      className="absolute w-40 h-40 border border-[#FF6321]/20 rounded-full"
                    />
                  ))}
                </div>
              )}

              <AnimatePresence mode="wait">
                {callState === 'idle' ? (
                  <motion.div 
                    key="idle"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="space-y-6"
                  >
                    <div className="w-20 h-20 bg-[#FF6321]/10 rounded-full flex items-center justify-center mx-auto">
                      <Phone className="w-8 h-8 text-[#FF6321]" />
                    </div>
                    <div>
                      <h4 className="text-2xl font-black mb-2">IVR Helpline</h4>
                      <p className="text-sm text-black/40">模拟交互式语音应答系统</p>
                    </div>
                    <button 
                      onClick={startCall}
                      className="group bg-[#FF6321] text-white px-8 py-4 rounded-2xl font-black text-sm hover:shadow-xl transition-all active:scale-95 flex items-center gap-2 mx-auto"
                    >
                      Call 1800-GS-HELP
                    </button>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="active"
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col h-full w-full relative z-10"
                  >
                    {/* Visual Call Background Effect */}
                    {(callState === 'connected' || callState === 'menu' || callState === 'village' || callState === 'feedback') && (
                      <div className="absolute inset-x-0 top-1/4 flex justify-center -z-10 opacity-20">
                        <motion.div 
                          animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                          transition={{ repeat: Infinity, duration: 3 }}
                          className="w-40 h-40 bg-[#FF6321] rounded-full blur-3xl"
                        />
                      </div>
                    )}

                    <div className="mt-8 relative">
                      {/* Twilio Webhook URL Tip for user */}
                      <div className="absolute -top-12 left-0 right-0 text-center">
                        <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-[8px] font-bold uppercase tracking-tight border border-blue-100">
                          Webhook: {window.location.origin}/api/ivr/voice
                        </span>
                      </div>
                      {/* Caller ID Avatar */}
                      <div className="w-16 h-16 bg-black/5 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-black/5 shadow-inner">
                        <motion.div
                          animate={{ scale: [1, 1.1, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                          className="w-10 h-10 bg-[#FF6321] text-white rounded-xl flex items-center justify-center font-black text-xs"
                        >
                          GS
                        </motion.div>
                      </div>
                      <motion.p 
                        animate={callState === 'calling' ? { opacity: [1, 0.5, 1] } : {}}
                        transition={{ duration: 1, repeat: Infinity }}
                        className={cn(
                          "font-mono text-[10px] font-bold uppercase tracking-widest mb-2 transition-colors",
                          callState === 'calling' ? "text-blue-500" : 
                          callState === 'recording' ? "text-red-500" :
                          "text-[#FF6321]"
                        )}
                      >
                        {callState === 'calling' ? 'DIALING...' : 
                         callState === 'recording' ? 'RECORDING' : 
                         callState === 'finished' ? 'ENDED' : 'CONNECTED'}
                      </motion.p>
                      <h4 className="text-xl font-black">GramSetu Core-AI</h4>
                      <p className="text-sm opacity-40 font-mono mt-1">{formatTime(seconds)}</p>
                      {callState !== 'menu' && callState !== 'connected' && callState !== 'calling' && (
                        <div className="mt-2 text-[10px] font-bold text-[#FF6321] uppercase">
                          LOC: {selectedVillageIVR}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex items-center justify-center py-8">
                      <div className="w-full space-y-4">
                        {activePrompt && (
                          <motion.div 
                            key={activePrompt}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-black/5 p-4 rounded-2xl text-[11px] font-medium leading-relaxed italic text-black/60 relative"
                          >
                            <Volume2 className="w-3 h-3 absolute -top-1.5 -left-1.5 text-[#FF6321]" />
                            "{activePrompt}"
                          </motion.div>
                        )}
                        
                        {callState === 'recording' && (
                          <div className="flex flex-col items-center gap-4">
                            {!isLiveRecording ? (
                              <button 
                                onClick={startLiveRecording}
                                className="w-16 h-16 bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg animate-pulse hover:bg-red-700 transition-colors"
                              >
                                <Mic className="w-6 h-6" />
                              </button>
                            ) : (
                              <button 
                                onClick={stopLiveRecording}
                                className="w-16 h-16 bg-black text-white rounded-full flex items-center justify-center shadow-lg animate-pulse"
                              >
                                <PhoneOff className="w-6 h-6" />
                              </button>
                            )}
                            <div className="flex flex-col items-center gap-3">
                              <div className="flex gap-1 items-end h-8">
                                {[0.4, 0.8, 0.6, 0.9, 0.5, 0.7, 0.3].map((h, i) => (
                                  <motion.div 
                                    key={i}
                                    animate={{ height: [`${h*100}%`, `${(1-h)*100}%`, `${h*100}%`] }}
                                    transition={{ repeat: Infinity, duration: 0.5 + i*0.1 }}
                                    className="w-1 bg-red-500 rounded-full"
                                  />
                                ))}
                              </div>
                              <span className="text-[10px] font-black uppercase text-red-500">
                                {isLiveRecording ? "Recording Live Audio..." : "Click Mic to Speak"}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Dial Pad */}
                    <div className={cn(
                      "grid grid-cols-3 gap-2 mb-8 px-4 transition-opacity",
                      callState === 'finished' ? "opacity-20 pointer-events-none" : "opacity-100"
                    )}>
                      {['1','2','3','4','5','6','7','8','9','*','0','#'].map(key => (
                        <button 
                          key={key}
                          onClick={() => handleKeyPress(key)}
                          className={cn(
                            "aspect-square rounded-full flex items-center justify-center text-lg font-black transition-all active:scale-90",
                            "bg-black/5 hover:bg-black/10 active:bg-[#FF6321] active:text-white"
                          )}
                        >
                          {key}
                        </button>
                      ))}
                    </div>

                    <button 
                      onClick={endCall}
                      className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg transition-all active:scale-95",
                        callState === 'finished' ? "bg-black text-white" : "bg-red-500 text-white shadow-red-500/20"
                      )}
                    >
                      {callState === 'finished' ? <RefreshCcw className="w-6 h-6" /> : <PhoneOff className="w-6 h-6" />}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Dashboard Info */}
      <div className="flex-1 space-y-10 pt-8">
        <div>
          <span className="bg-[#FF6321]/10 text-[#FF6321] px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">Experimental Feature</span>
          <h2 className="text-4xl lg:text-5xl font-black mt-4 leading-tight">Digital Bridge for the Non-Digital Member</h2>
          <p className="text-black/50 mt-4 text-lg max-w-xl leading-relaxed">
            Our IVR Helpline uses Natural Language Processing to convert traditional phone calls into actionable digital reports.
          </p>
          <p className="text-black/40 mt-4 text-xs leading-relaxed italic border-l-2 border-[#FF6321] pl-3">
            Real Connectivity: Point your Twilio number webhook to <code className="bg-black/5 px-1 rounded">/api/ivr/voice</code> to enable PSTN access.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="p-8 bg-black/5 rounded-[2.5rem] border border-black/5">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-6">
              <Mic className="w-6 h-6 text-[#FF6321]" />
            </div>
            <h4 className="text-lg font-black mb-2">Speech-to-Text</h4>
            <p className="text-sm text-black/50 leading-relaxed">Voice reports are transcribed onto our blockchain-inspired ledger for authority review.</p>
          </div>

          <div className="p-8 bg-black/20 text-white rounded-[2.5rem] border border-white/5">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center shadow-sm mb-6">
              <RefreshCcw className="w-6 h-6 text-[#FF6321]" />
            </div>
            <h4 className="text-lg font-black mb-2">Automated Sync</h4>
            <p className="text-sm text-white/40 leading-relaxed">System automatically maps IVR input to categories based on keyword extraction.</p>
          </div>
        </div>

        {/* Live Transcription Preview (Simulation) */}
        {(callState === 'recording' || transcription || isLiveRecording) && (
          <div className="p-8 border-2 border-black/5 rounded-[3rem] bg-white shadow-xl">
             <div className="flex items-center justify-between mb-6">
               <div className="flex items-center gap-3">
                 <div className={cn("w-3 h-3 rounded-full animate-pulse", isLiveRecording ? "bg-red-600" : "bg-red-500")} />
                 <h5 className="font-black uppercase text-xs tracking-widest">
                   {isLiveRecording ? "Live Recording Active" : "AI Transcription Output"}
                 </h5>
               </div>
               
               <div className="flex gap-2">
                 {callState === 'recording' && transcription === "" && !isLiveRecording && (
                   <div className="text-[10px] font-black uppercase text-black/40 px-3 py-1 bg-black/5 rounded-full">
                     Listening for valid audio...
                   </div>
                 )}
               </div>
             </div>
             
             <div className="min-h-[100px] p-6 bg-black/[0.02] rounded-2xl border border-black/5 font-mono text-sm leading-relaxed">
                {isProcessingLive ? (
                  <div className="flex items-center gap-2 text-black/40">
                    <RefreshCcw className="w-4 h-4 animate-spin" />
                    <span>Gemini is transcribing your live audio...</span>
                  </div>
                ) : transcription ? (
                  <span className="text-black/80">"{transcription}"</span>
                ) : isLiveRecording ? (
                  <span className="text-red-500 font-bold animate-pulse">Speak now... (Limit: 60s)</span>
                ) : (
                  <span className="text-black/20 italic">Click "Start Live Mic Recording" to test real voice recognition.</span>
                )}
             </div>

             {callState === 'recording' && transcription && (
               <div className="mt-6 flex justify-end">
                 <button 
                  onClick={submitVoiceReport}
                  className="bg-[#141414] text-white px-6 py-3 rounded-xl font-black text-xs hover:bg-[#FF6321] transition-colors"
                 >
                   Finalize Event Report
                 </button>
               </div>
             )}

             {generatedToken && (
               <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-8 p-6 bg-green-50 border border-green-200 rounded-3xl flex items-center gap-6"
               >
                 <div className="w-14 h-14 bg-green-600 rounded-2xl flex items-center justify-center text-white">
                   <ShieldCheck className="w-8 h-8" />
                 </div>
                 <div>
                    <h6 className="text-green-900 font-bold">Token Successfully Bound</h6>
                    <p className="text-green-700/60 text-xs">Citizen assigned token <span className="font-black text-green-900">{generatedToken}</span> via voice verification.</p>
                 </div>
               </motion.div>
             )}
          </div>
        )}
      </div>
    </div>
  );
}

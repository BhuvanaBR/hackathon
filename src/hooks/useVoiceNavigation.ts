import { useEffect, useState, useCallback } from 'react';

// Using standard SpeechRecognition if available, or prefixes for older browsers
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export interface VoiceCommand {
  keywords: string[];
  action: () => void;
  label: string;
}

export function useVoiceNavigation(commands: VoiceCommand[]) {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [lastCommand, setLastCommand] = useState<string | null>(null);

  useEffect(() => {
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported in this browser.");
      return;
    }

    const reco = new SpeechRecognition();
    reco.continuous = true;
    reco.interimResults = false;
    reco.lang = 'en-IN'; // Optimized for Indian English/Accents

    reco.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
      console.log("[VOICE-NAV] Detected:", transcript);
      setLastCommand(transcript);

      for (const cmd of commands) {
        if (cmd.keywords.some(kw => transcript.includes(kw.toLowerCase()))) {
          console.log(`[VOICE-NAV] Executing: ${cmd.label}`);
          cmd.action();
          // Provide subtle audio feedback
          const utterance = new SpeechSynthesisUtterance(`Switching to ${cmd.label}`);
          utterance.volume = 0.5;
          utterance.rate = 1.2;
          window.speechSynthesis.speak(utterance);
          break;
        }
      }
    };

    reco.onstart = () => setIsListening(true);
    reco.onend = () => {
      setIsListening(false);
      // Restart if intended? For now keep it as a toggle
    };

    setRecognition(reco);

    return () => {
      if (reco) reco.stop();
    };
  }, [commands]);

  const toggleListening = useCallback(() => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
    } else {
      try {
        recognition.start();
      } catch (e) {
        console.error("Recognition start failed:", e);
      }
    }
  }, [recognition, isListening]);

  return { isListening, toggleListening, lastCommand };
}

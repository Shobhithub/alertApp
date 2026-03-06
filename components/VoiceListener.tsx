
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { PANIC_KEYWORDS } from '../constants';

interface VoiceListenerProps {
  onPanicDetected: (text: string) => void;
}

const VoiceListener: React.FC<VoiceListenerProps> = ({ onPanicDetected }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const lastDetectionRef = useRef<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);

  const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const createBlob = (data: Float32Array) => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  const startListening = async () => {
    try {
      setError(null);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsListening(true);
            const source = audioContext.createMediaStreamSource(stream);
            const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              const lowerText = text.toLowerCase();
              setTranscription(prev => (prev + ' ' + text).slice(-100));
              
              const isPanic = PANIC_KEYWORDS.some(keyword => lowerText.includes(keyword.toLowerCase()));
              
              if (isPanic) {
                const now = Date.now();
                if (now - lastDetectionRef.current > 15000) {
                  lastDetectionRef.current = now;
                  onPanicDetected(text);
                }
              }
            }
          },
          onerror: (e) => {
            setError('Connection lost. Please restart listener.');
            setIsListening(false);
          },
          onclose: () => {
            setIsListening(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          systemInstruction: 'You are an emergency distress monitor. Listen for panic words like "help", "emergency", "danger", or "save me".'
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err: any) {
      setError(err.message || 'Microphone access denied or API error.');
    }
  };

  const stopListening = () => {
    setIsListening(false);
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setTranscription('');
  };

  useEffect(() => {
    return () => stopListening();
  }, []);

  return (
    <div className="w-full max-w-sm p-4 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center gap-4 transition-all hover:border-red-900/50 shadow-xl">
      <button 
        onClick={isListening ? stopListening : startListening}
        className={`h-12 w-12 rounded-full flex items-center justify-center transition-all shadow-lg ${isListening ? 'bg-red-600 animate-pulse' : 'bg-zinc-800 hover:bg-zinc-700'}`}
      >
        {isListening ? (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        )}
      </button>
      
      <div className="flex-1 overflow-hidden">
        <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
          {isListening ? 'AI Secure Ear' : 'System Guard'}
        </h4>
        <div className="text-[11px] text-zinc-400 truncate italic mt-0.5 leading-tight">
          {error ? <span className="text-red-500">{error}</span> : transcription || (isListening ? 'Monitoring environment...' : 'Enable for hands-free alert')}
        </div>
      </div>

      {isListening && (
        <div className="flex gap-1 h-2 items-end">
          <div className="w-0.5 bg-red-600 animate-[bounce_0.6s_infinite]"></div>
          <div className="w-0.5 bg-red-600 animate-[bounce_0.8s_infinite]"></div>
          <div className="w-0.5 bg-red-600 animate-[bounce_0.5s_infinite]"></div>
        </div>
      )}
    </div>
  );
};

export default VoiceListener;

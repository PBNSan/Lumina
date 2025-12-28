
import React, { useEffect, useRef, useState } from 'react';
import { LandmarkIdentity, LandmarkHistory } from '../types';

interface LandmarkDetailsProps {
  identity: LandmarkIdentity;
  history: LandmarkHistory;
  audioData: Uint8Array | null;
  onReset: () => void;
}

const LandmarkDetails: React.FC<LandmarkDetailsProps> = ({ identity, history, audioData, onReset }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    return () => {
      sourceNodeRef.current?.stop();
    };
  }, []);

  const playAudio = async () => {
    if (!audioData) return;
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const ctx = audioContextRef.current;
    
    // Simple manual decode since we used raw PCM logic in service
    // But for the sake of standard browser play, we ensure we use a clean buffer
    // Our service already provides a decoder. Let's use it.
    const { decodeAudio } = await import('../services/geminiService');
    const buffer = await decodeAudio(audioData, ctx);
    
    sourceNodeRef.current = ctx.createBufferSource();
    sourceNodeRef.current.buffer = buffer;
    sourceNodeRef.current.connect(ctx.destination);
    sourceNodeRef.current.onended = () => setIsPlaying(false);
    
    sourceNodeRef.current.start();
    setIsPlaying(true);
  };

  const stopAudio = () => {
    sourceNodeRef.current?.stop();
    setIsPlaying(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black flex flex-col">
      {/* Narrative AR Overlay */}
      <div className="relative h-64 md:h-96 bg-zinc-900 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 ar-overlay pointer-events-none z-10" />
        <div className="absolute inset-0 opacity-40 blur-sm scale-110">
            {/* Ambient background effect */}
            <div className="w-full h-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-rose-500/20 animate-pulse" />
        </div>
        
        <div className="relative z-20 text-center px-6 max-w-2xl">
          <div className="inline-block px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold tracking-widest uppercase mb-4">
            Live Recognition
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-2 tracking-tight text-white drop-shadow-lg">
            {identity.name}
          </h1>
          <p className="text-xl text-white/70 font-light drop-shadow">
            {identity.location}
          </p>

          <div className="mt-8 flex justify-center">
            {isPlaying ? (
              <button 
                onClick={stopAudio}
                className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-white/20 transition-all group"
              >
                <div className="flex space-x-1 items-center">
                    <div className="w-1 bg-white h-4 animate-bounce" style={{animationDelay: '0s'}} />
                    <div className="w-1 bg-white h-6 animate-bounce" style={{animationDelay: '0.1s'}} />
                    <div className="w-1 bg-white h-4 animate-bounce" style={{animationDelay: '0.2s'}} />
                </div>
              </button>
            ) : (
              <button 
                onClick={playAudio}
                className="w-16 h-16 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-500 shadow-xl shadow-indigo-600/20 transition-all transform hover:scale-105"
              >
                <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="flex-1 bg-zinc-950 p-6 md:p-12">
        <div className="max-w-4xl mx-auto space-y-12">
          
          <section>
            <h2 className="text-2xl font-bold mb-6 text-white border-b border-white/10 pb-4">Historical Context</h2>
            <p className="text-zinc-400 leading-relaxed text-lg whitespace-pre-line">
              {history.description}
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-white border-b border-white/10 pb-4">Did You Know?</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {history.funFacts.map((fact, i) => (
                <div key={i} className="p-6 rounded-2xl bg-zinc-900 border border-white/5 hover:border-indigo-500/30 transition-colors">
                  <div className="text-indigo-500 mb-2 font-mono text-sm">#0{i+1}</div>
                  <p className="text-zinc-300 leading-snug">{fact}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-bold mb-4 text-zinc-500 uppercase tracking-widest">Grounded Search Sources</h2>
            <div className="flex flex-wrap gap-2">
              {history.sources.map((source, i) => (
                <a 
                  key={i} 
                  href={source.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 text-zinc-400 text-xs border border-white/5 hover:text-white hover:border-zinc-700 transition-all flex items-center space-x-2"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                  <span>{source.title.length > 30 ? source.title.substring(0, 30) + '...' : source.title}</span>
                </a>
              ))}
            </div>
          </section>

          <div className="pt-12 pb-24 text-center">
            <button 
              onClick={onReset}
              className="bg-white text-black px-12 py-4 rounded-full font-bold hover:bg-zinc-200 transition-all shadow-xl"
            >
              Scan Another Landmark
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandmarkDetails;

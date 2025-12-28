
import React, { useState } from 'react';
import CameraCapture from './components/CameraCapture';
import LandmarkDetails from './components/LandmarkDetails';
import { TourState } from './types';
import * as gemini from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<TourState>({
    step: 'idle',
    imagePreview: null,
    identity: null,
    history: null,
    audioBlob: null,
    error: null,
  });

  const handleCapture = async (base64: string) => {
    setState(prev => ({ 
      ...prev, 
      step: 'analyzing', 
      imagePreview: base64,
      error: null 
    }));

    try {
      // Step 1: Vision - Identify the landmark
      const identity = await gemini.identifyLandmark(base64);
      
      setState(prev => ({ 
        ...prev, 
        step: 'searching', 
        identity 
      }));

      // Step 2: Search - Get grounded history and facts
      const history = await gemini.fetchLandmarkHistory(identity);
      
      setState(prev => ({ 
        ...prev, 
        history 
      }));

      // Step 3: Audio - Generate narration
      const audioData = await gemini.generateNarration(history.narrativeScript);

      setState(prev => ({ 
        ...prev, 
        step: 'presenting',
        audioBlob: new Blob([audioData]) // We store the raw bytes in audioBlob for simplicity, but we pass raw bytes to details
      }));

      // For standard usage in LandmarkDetails, we'll pass the actual Uint8Array
      (window as any)._currentAudioData = audioData;

    } catch (err: any) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        step: 'idle', 
        error: err.message || "An unexpected error occurred. Please try again." 
      }));
    }
  };

  const handleReset = () => {
    setState({
      step: 'idle',
      imagePreview: null,
      identity: null,
      history: null,
      audioBlob: null,
      error: null,
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 p-6 z-40 bg-gradient-to-b from-black to-transparent">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tighter">Lumina Tour</span>
          </div>
          {state.step !== 'idle' && (
             <button 
                onClick={handleReset}
                className="text-zinc-400 hover:text-white transition-colors"
             >
                Cancel
             </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-4xl pt-24">
        {state.step === 'idle' && (
          <div className="text-center mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight text-white">
              Every city has <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-rose-400">a story to tell.</span>
            </h1>
            <p className="text-zinc-400 text-lg md:text-xl max-w-xl mx-auto mb-12 font-light">
              Point your camera at any landmark to reveal its hidden history through the eyes of Gemini AI.
            </p>
            <CameraCapture onCapture={handleCapture} disabled={false} />
            
            {state.error && (
              <div className="mt-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 max-w-md mx-auto">
                {state.error}
              </div>
            )}
          </div>
        )}

        {(state.step === 'analyzing' || state.step === 'searching') && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="relative mb-12">
                <div className="w-32 h-32 rounded-full border-2 border-indigo-500/20 flex items-center justify-center animate-spin-slow">
                    <div className="w-24 h-24 rounded-full border-4 border-t-indigo-500 border-r-transparent border-b-indigo-500/10 border-l-transparent animate-spin" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-10 h-10 text-indigo-500 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                    </svg>
                </div>
            </div>
            
            <h2 className="text-2xl font-semibold mb-2">
              {state.step === 'analyzing' ? 'Analyzing Landmark...' : `Researching ${state.identity?.name}...`}
            </h2>
            <p className="text-zinc-500 text-center max-w-xs">
              {state.step === 'analyzing' 
                ? 'Gemini Pro is identifying your photo and matching it against global landmarks.'
                : 'Searching across the web to find the most accurate history and current facts.'}
            </p>

            {state.imagePreview && (
                <div className="mt-12 rounded-3xl overflow-hidden border border-white/10 w-64 aspect-video shadow-2xl grayscale hover:grayscale-0 transition-all duration-700">
                    <img src={state.imagePreview} className="w-full h-full object-cover" alt="Preview" />
                </div>
            )}
          </div>
        )}

        {state.step === 'presenting' && state.identity && state.history && (
          <LandmarkDetails 
            identity={state.identity} 
            history={state.history} 
            audioData={(window as any)._currentAudioData || null}
            onReset={handleReset}
          />
        )}
      </main>

      {/* Footer Info */}
      <footer className="fixed bottom-0 left-0 right-0 p-8 flex justify-center pointer-events-none opacity-40">
        <div className="text-xs font-mono tracking-widest text-zinc-600 uppercase">
          Powered by Google Gemini 3 Pro & Flash
        </div>
      </footer>

      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default App;

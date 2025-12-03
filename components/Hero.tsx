
import React, { useState, useEffect } from 'react';
import { ArrowRight, Sparkles, Mic, MicOff } from 'lucide-react';

interface HeroProps {
  onStart: (prompt: string) => void;
}

export const Hero: React.FC<HeroProps> = ({ onStart }) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).webkitSpeechRecognition) {
      const recognitionInstance = new (window as any).webkitSpeechRecognition();
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = false;
      
      recognitionInstance.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev ? prev + ' ' + transcript : transcript));
        setIsListening(false);
      };

      recognitionInstance.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognitionInstance);
    }
  }, []);

  const toggleListening = () => {
    if (!recognition) {
        alert("Speech recognition not supported in this browser.");
        return;
    }
    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
      setIsListening(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onStart(input);
    }
  };

  const suggestions = [
    "A landing page for a coffee shop with a hero image",
    "A personal portfolio with a dark theme and projects grid",
    "A dashboard with a sidebar and sales charts",
    "A login form with glassmorphism effect"
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full max-w-3xl mx-auto px-4 animate-fade-in">
      <div className="mb-8 relative">
         <div className="absolute -inset-1 bg-gradient-to-r from-primary to-purple-600 rounded-full blur opacity-25"></div>
         <div className="relative bg-surfaceHighlight border border-white/10 rounded-full px-4 py-1.5 flex items-center gap-2 text-sm text-gray-300">
            <Sparkles className="w-4 h-4 text-yellow-400" />
            <span>Powered by Gemini 3.0 Pro</span>
         </div>
      </div>
      
      <h1 className="text-4xl md:text-5xl font-bold text-center text-white mb-6 tracking-tight">
        What do you want to <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">build today?</span>
      </h1>
      
      <p className="text-lg text-gray-400 text-center mb-10 max-w-xl">
        Describe your dream website or application, and I'll generate the code for you instantly.
      </p>

      <form onSubmit={handleSubmit} className="w-full max-w-2xl relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-primary to-purple-600 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
        <div className="relative flex items-center">
            <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your app (e.g., 'A modern landing page for a SaaS startup')..."
            className="w-full bg-[#1e1e22] text-white border border-white/10 rounded-2xl px-6 py-5 pr-24 text-lg placeholder-gray-500 focus:outline-none focus:border-white/20 focus:ring-1 focus:ring-white/20 shadow-2xl transition-all"
            autoFocus
            />
            
            <div className="absolute right-3 top-3 bottom-3 flex items-center gap-2">
                 <button
                    type="button"
                    onClick={toggleListening}
                    className={`aspect-square h-full rounded-xl flex items-center justify-center transition-all ${isListening ? 'bg-red-500/20 text-red-500 animate-pulse' : 'text-gray-400 hover:text-white hover:bg-surfaceHighlight'}`}
                    title="Voice Input"
                >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                    type="submit"
                    className="aspect-square h-full bg-primary hover:bg-primaryHover text-white rounded-xl flex items-center justify-center transition-all disabled:opacity-50 disabled:hover:bg-primary"
                    disabled={!input.trim()}
                >
                    <ArrowRight className="w-6 h-6" />
                </button>
            </div>
        </div>
      </form>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onStart(suggestion)}
            className="text-left px-4 py-3 bg-surface border border-white/5 hover:border-white/10 hover:bg-surfaceHighlight rounded-xl text-sm text-gray-400 hover:text-white transition-all duration-200"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
};

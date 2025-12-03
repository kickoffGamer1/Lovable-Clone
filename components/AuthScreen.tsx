import React from 'react';
import { Sparkles, Mail } from 'lucide-react';

interface AuthScreenProps {
  onLogin: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#09090b] text-white p-4 relative overflow-hidden font-sans">
        {/* Background Effects */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] animate-pulse-slow"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/20 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>
        </div>

        <div className="w-full max-w-md bg-surface border border-white/5 rounded-2xl p-8 shadow-2xl relative z-10 backdrop-blur-xl">
            <div className="flex flex-col items-center text-center mb-8">
                <div className="w-12 h-12 bg-gradient-to-br from-primary to-purple-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-primary/25">
                    <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold mb-2 tracking-tight text-white">Welcome to Lovable Clone</h1>
                <p className="text-gray-400 text-sm">Sign in to start generating React apps with AI.</p>
            </div>

            <div className="space-y-3">
                <button 
                    onClick={onLogin}
                    className="w-full flex items-center justify-center gap-3 bg-white text-black hover:bg-gray-100 px-4 py-3 rounded-xl font-medium transition-all duration-200 group relative overflow-hidden"
                >
                     <img 
                        src="https://www.google.com/favicon.ico" 
                        alt="Google" 
                        className="w-5 h-5 group-hover:scale-110 transition-transform" 
                    />
                    <span>Continue with Google</span>
                </button>
                
                <button 
                    onClick={onLogin}
                    className="w-full flex items-center justify-center gap-3 bg-surfaceHighlight hover:bg-[#3f3f46] text-white border border-white/5 px-4 py-3 rounded-xl font-medium transition-all duration-200"
                >
                    <Mail className="w-5 h-5" />
                    <span>Continue with Email</span>
                </button>
            </div>

            <div className="mt-8 pt-6 border-t border-white/5 text-center">
                <p className="text-xs text-gray-500">
                    By clicking continue, you agree to our <span className="text-gray-400 cursor-pointer hover:underline">Terms of Service</span> and <span className="text-gray-400 cursor-pointer hover:underline">Privacy Policy</span>.
                </p>
            </div>
        </div>
        
        <div className="absolute bottom-8 text-center">
            <p className="text-xs text-gray-600">Powered by Gemini 2.5 Flash</p>
        </div>
    </div>
  );
};
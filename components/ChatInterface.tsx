import React, { useRef, useEffect, useState } from 'react';
import { Send, User, Bot, Sparkles, Volume2, StopCircle, Loader2, Mic, MicOff, Image as ImageIcon, Paperclip, Search, Code, Palette, X, Eye } from 'lucide-react';
import { Message, AppMode, ImageGenerationConfig, AspectRatio, ImageSize } from '../types';
import { generateSpeech } from '../services/geminiService';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string, mode: AppMode, imageConfig?: ImageGenerationConfig, attachment?: string, useSearch?: boolean) => void;
  isLoading: boolean;
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onViewPreview?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
    messages, 
    onSendMessage, 
    isLoading,
    currentMode,
    onModeChange,
    onViewPreview
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Tools State
  const [useSearch, setUseSearch] = useState(false);
  const [imageConfig, setImageConfig] = useState<ImageGenerationConfig>({ size: '1K', aspectRatio: '1:1' });
  const [attachment, setAttachment] = useState<string | null>(null);
  
  // Audio State
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Init Speech Recognition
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
        console.error('Speech error', event.error);
        setIsListening(false);
      };
      
      recognitionInstance.onend = () => setIsListening(false);
      setRecognition(recognitionInstance);
    }
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (audioSourceRef.current) audioSourceRef.current.stop();
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && !attachment) || isLoading) return;
    
    // Use attachment as base for edit mode if present, otherwise regular send
    if (attachment && currentMode === 'image') {
       onSendMessage(input, 'image', undefined, attachment);
    } else {
       onSendMessage(input, currentMode, imageConfig, undefined, useSearch);
    }
    
    setInput('');
    setAttachment(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleListening = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
      setIsListening(true);
    }
  };

  const stopAudio = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }
    setPlayingMessageId(null);
  };

  const handlePlayAudio = async (messageId: string, text: string) => {
    if (playingMessageId === messageId) {
      stopAudio();
      return;
    }
    stopAudio();
    setLoadingAudioId(messageId);

    try {
      const base64Audio = await generateSpeech(text);
      if (!audioContextRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);

      const audioBuffer = await ctx.decodeAudioData(bytes.buffer);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        setPlayingMessageId(null);
        audioSourceRef.current = null;
      };
      source.start();
      audioSourceRef.current = source;
      setPlayingMessageId(messageId);
    } catch (error) {
      console.error("Error playing audio:", error);
    } finally {
      setLoadingAudioId(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setAttachment(base64String);
        // Auto-switch to image mode if uploading
        onModeChange('image');
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface border-r border-white/5">
      
      {/* Header */}
      <div className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-surface flex-shrink-0">
        <div className="font-semibold text-gray-200">Assistant</div>
        {onViewPreview && (
            <button 
            onClick={onViewPreview}
            className="text-xs flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surfaceHighlight hover:bg-zinc-700 text-gray-300 transition-colors border border-white/5"
            >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">View Preview</span>
            </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 space-y-4 opacity-50">
            <Sparkles className="w-12 h-12" />
            <p className="text-sm">Start building, chatting, or creating.</p>
          </div>
        )}
        
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-primary" />
              </div>
            )}
            
            <div className={`max-w-[85%] flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                {/* Text Content */}
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user' 
                    ? 'bg-primary text-white rounded-br-none' 
                    : 'bg-surfaceHighlight text-gray-200 rounded-bl-none'
                }`}>
                    {msg.content}
                </div>

                {/* Image Content */}
                {msg.image && (
                    <div className="rounded-xl overflow-hidden border border-white/10 mt-1 max-w-full">
                        <img src={msg.image} alt="Generated" className="max-w-full h-auto" />
                    </div>
                )}

                {/* Audio Control */}
                {msg.role === 'assistant' && !msg.image && (
                <button
                    onClick={() => handlePlayAudio(msg.id, msg.content)}
                    disabled={loadingAudioId !== null && loadingAudioId !== msg.id}
                    className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                        playingMessageId === msg.id ? 'text-primary bg-primary/10' : 'text-gray-500 hover:text-white hover:bg-surfaceHighlight'
                    }`}
                    title="Read aloud"
                >
                    {loadingAudioId === msg.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                    ) : playingMessageId === msg.id ? (
                    <StopCircle className="w-4 h-4" />
                    ) : (
                    <Volume2 className="w-4 h-4" />
                    )}
                </button>
                )}
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-surfaceHighlight flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-gray-400" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
             <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-primary" />
              </div>
              <div className="bg-surfaceHighlight rounded-2xl rounded-bl-none px-4 py-3 flex items-center">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-surface border-t border-white/5 space-y-3">
        
        {/* Mode & Tools Toolbar */}
        <div className="flex items-center justify-between overflow-x-auto pb-2 gap-4">
            <div className="flex items-center gap-1 bg-surfaceHighlight p-1 rounded-lg flex-shrink-0">
                <button 
                    onClick={() => onModeChange('code')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-all ${currentMode === 'code' ? 'bg-primary text-white shadow' : 'text-gray-400 hover:text-white'}`}
                >
                    <Code className="w-3.5 h-3.5" />
                    Code
                </button>
                <button 
                    onClick={() => onModeChange('chat')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-all ${currentMode === 'chat' ? 'bg-primary text-white shadow' : 'text-gray-400 hover:text-white'}`}
                >
                    <Bot className="w-3.5 h-3.5" />
                    Chat
                </button>
                <button 
                    onClick={() => onModeChange('image')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-all ${currentMode === 'image' ? 'bg-primary text-white shadow' : 'text-gray-400 hover:text-white'}`}
                >
                    <Palette className="w-3.5 h-3.5" />
                    Image
                </button>
            </div>

            {currentMode === 'chat' && (
                <button
                    onClick={() => setUseSearch(!useSearch)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors border ${
                        useSearch 
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' 
                        : 'bg-transparent text-gray-400 border-white/10 hover:border-white/20'
                    }`}
                >
                    <Search className="w-3.5 h-3.5" />
                    Google Search
                </button>
            )}

            {currentMode === 'image' && !attachment && (
                <div className="flex items-center gap-2">
                    <select 
                        value={imageConfig.size}
                        onChange={(e) => setImageConfig({...imageConfig, size: e.target.value as ImageSize})}
                        className="bg-surfaceHighlight text-xs text-white border border-white/10 rounded-md px-2 py-1 focus:outline-none focus:border-white/20"
                    >
                        <option value="1K">1K</option>
                        <option value="2K">2K</option>
                        <option value="4K">4K</option>
                    </select>
                    <select 
                        value={imageConfig.aspectRatio}
                        onChange={(e) => setImageConfig({...imageConfig, aspectRatio: e.target.value as AspectRatio})}
                        className="bg-surfaceHighlight text-xs text-white border border-white/10 rounded-md px-2 py-1 focus:outline-none focus:border-white/20 w-20"
                    >
                        <option value="1:1">1:1</option>
                        <option value="16:9">16:9</option>
                        <option value="4:3">4:3</option>
                        <option value="3:4">3:4</option>
                        <option value="9:16">9:16</option>
                    </select>
                </div>
            )}
        </div>

        {attachment && (
            <div className="flex items-center gap-2 px-3 py-2 bg-surfaceHighlight rounded-lg border border-white/10 w-fit">
                <ImageIcon className="w-4 h-4 text-primary" />
                <span className="text-xs text-gray-300">Image attached</span>
                <button onClick={() => setAttachment(null)} className="ml-2 hover:text-white text-gray-500">
                    <X className="w-3 h-3" />
                </button>
            </div>
        )}

        <form onSubmit={handleSubmit} className="relative">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
                currentMode === 'code' ? "Describe your app..." :
                currentMode === 'image' ? (attachment ? "Describe how to edit this image..." : "Describe the image to generate...") :
                "Ask me anything..."
            }
            className="w-full bg-surfaceHighlight text-white placeholder-gray-500 rounded-xl px-4 py-3 pr-24 focus:outline-none focus:ring-1 focus:ring-primary resize-none h-[52px] max-h-[120px] scrollbar-hide"
            style={{ minHeight: '52px' }}
          />
          
          <div className="absolute right-2 top-2 flex items-center gap-1">
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange}
            />
            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-gray-400 hover:text-white rounded-lg transition-colors"
                title="Attach Image"
            >
                <Paperclip className="w-5 h-5" />
            </button>
            
            <button
                type="button"
                onClick={toggleListening}
                className={`p-2 rounded-lg transition-colors ${isListening ? 'text-red-500 bg-red-500/10' : 'text-gray-400 hover:text-white'}`}
                title="Voice Input"
            >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            
            <button
                type="submit"
                disabled={(!input.trim() && !attachment) || isLoading}
                className="p-2 text-primary hover:text-primaryHover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
                <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
        <div className="text-xs text-center text-gray-600">
          AI can make mistakes. Review generated code.
        </div>
      </div>
    </div>
  );
};
import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatInterface } from './components/ChatInterface';
import { PreviewPane } from './components/PreviewPane';
import { Hero } from './components/Hero';
import { AuthScreen } from './components/AuthScreen';
import { generateCode, generateChatResponse, generateImage, editImage } from './services/geminiService';
import { Message, AppMode, ImageGenerationConfig, Project, HistoryItem, ViewMode } from './types';
import { createPatch, applyPatch } from './utils/diff';

const App = () => {
  // Global State
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem('lovable_projects');
    try {
        const parsed = saved ? JSON.parse(saved) : [];
        // Migration: Ensure history items are objects if loaded from old format
        return parsed.map((p: any) => ({
            ...p,
            codeHistory: Array.isArray(p.codeHistory) 
                ? p.codeHistory.map((h: any) => typeof h === 'string' ? { type: 'full', content: h, timestamp: Date.now() } : h)
                : []
        }));
    } catch (e) {
        console.error("Failed to load projects", e);
        return [];
    }
  });
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);

  // Editor State (Active Project)
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentCode, setCurrentCode] = useState<string | null>(null);
  const [codeHistory, setCodeHistory] = useState<HistoryItem[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.PREVIEW);
  
  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentMode, setCurrentMode] = useState<AppMode>('code');
  const [error, setError] = useState<string | null>(null);
  
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Persistence for Projects
  useEffect(() => {
    localStorage.setItem('lovable_projects', JSON.stringify(projects));
  }, [projects]);

  // Persistence for Active Project Session
  useEffect(() => {
    const savedProjectId = localStorage.getItem('lovable_active_project');
    if (savedProjectId && !currentProjectId && projects.length > 0) {
        // Validate project exists
        const proj = projects.find(p => p.id === savedProjectId);
        if (proj) {
            handleLoadProject(savedProjectId);
        }
    }
  }, [projects.length]); // Dependency on projects.length ensures we check after initial load

  useEffect(() => {
     if (currentProjectId) {
         localStorage.setItem('lovable_active_project', currentProjectId);
     }
  }, [currentProjectId]);

  // Project Helper Methods
  const saveProjectState = (id: string, msgs: Message[], code: string | null, history: HistoryItem[], idx: number) => {
    setProjects(prev => prev.map(p => 
      p.id === id ? { 
        ...p, 
        messages: msgs, 
        currentCode: code,
        codeHistory: history,
        historyIndex: idx
      } : p
    ));
  };

  const createNewProject = (firstPrompt: string, firstMessage: Message): string => {
    const newId = Date.now().toString();
    const name = firstPrompt.length > 30 ? firstPrompt.substring(0, 30) + '...' : firstPrompt;
    
    const newProject: Project = {
      id: newId,
      name,
      messages: [firstMessage],
      currentCode: null,
      createdAt: Date.now(),
      codeHistory: [],
      historyIndex: -1
    };
    
    setProjects(prev => [newProject, ...prev]);
    setCurrentProjectId(newId);
    
    // Reset history state for new project
    setCodeHistory([]);
    setHistoryIndex(-1);
    
    return newId;
  };

  // Helper to append a new state to history using Diffing
  const pushToHistory = (newCode: string) => {
    // If no history, push full
    if (historyIndex === -1 || codeHistory.length === 0) {
        const newItem: HistoryItem = { type: 'full', content: newCode, timestamp: Date.now() };
        setCodeHistory([newItem]);
        setHistoryIndex(0);
        return [newItem];
    }

    // Remove any future history (redo stack)
    const historyUpToCurrent = codeHistory.slice(0, historyIndex + 1);
    
    // Compute Diff against PREVIOUS STATE
    const previousCode = currentCode || '';
    
    // Create Patch
    const patch = createPatch(previousCode, newCode);
    const newItem: HistoryItem = { type: 'patch', content: patch, timestamp: Date.now() };
    
    const newHistory = [...historyUpToCurrent, newItem];
    setCodeHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    return newHistory;
  };

  // Helper to Reconstruct code from history
  const reconstructCode = (history: HistoryItem[], index: number): string => {
    if (index < 0 || index >= history.length) return '';
    
    // Find the nearest 'full' snapshot backwards from index
    let snapshotIndex = index;
    while (snapshotIndex >= 0 && history[snapshotIndex].type === 'patch') {
        snapshotIndex--;
    }

    if (snapshotIndex < 0) return ''; // Should not happen if first item is full

    let code = history[snapshotIndex].content;
    
    // Apply patches forward
    for (let i = snapshotIndex + 1; i <= index; i++) {
        if (history[i].type === 'patch') {
            code = applyPatch(code, history[i].content);
        } else {
             // If we hit a full snapshot (unexpected in linear forward, but possible if we add snapshots later)
            code = history[i].content;
        }
    }
    return code;
  };

  const handleSendMessage = async (
      content: string, 
      mode: AppMode = 'code', 
      imageConfig?: ImageGenerationConfig,
      attachment?: string,
      useSearch?: boolean
    ) => {
    
    setHasStarted(true);
    setError(null);
    setCurrentMode(mode);
    
    const userMsg: Message = {
      role: 'user',
      content,
      id: Date.now().toString(),
      timestamp: Date.now(),
      image: attachment // Show uploaded image in chat
    };
    
    // Update local UI state first
    const newHistoryMsgs = [...messages, userMsg];
    setMessages(newHistoryMsgs);
    
    // Handle Project Creation/Update
    let activeId = currentProjectId;
    if (!activeId) {
       activeId = createNewProject(content, userMsg);
    } else {
       saveProjectState(activeId, newHistoryMsgs, currentCode, codeHistory, historyIndex);
    }

    setIsLoading(true);

    try {
      let responseContent = "";
      let responseImage = undefined;
      let generatedCode = currentCode;
      let newCodeHistory = codeHistory;
      let newHistoryIndex = historyIndex;

      if (mode === 'code') {
        generatedCode = await generateCode(content, messages, currentCode);
        setCurrentCode(generatedCode);
        setViewMode(ViewMode.PREVIEW); // Auto switch to preview on new code
        responseContent = "I've updated the code based on your request. Check the preview!";

        newCodeHistory = pushToHistory(generatedCode);
        newHistoryIndex = newCodeHistory.length - 1;

      } 
      else if (mode === 'chat') {
        responseContent = await generateChatResponse(content, messages, !!useSearch);
      } 
      else if (mode === 'image') {
        if (attachment) {
           // Edit Mode
           const cleanBase64 = attachment.split(',')[1];
           responseImage = await editImage(content, cleanBase64);
           responseContent = "Here is the edited image:";
        } else {
           // Generate Mode
           if (!imageConfig) throw new Error("Image config missing");
           responseImage = await generateImage(content, imageConfig);
           responseContent = `Here is your ${imageConfig.size} image with aspect ratio ${imageConfig.aspectRatio}:`;
        }
      }

      const assistantMsg: Message = {
        role: 'assistant',
        content: responseContent,
        id: (Date.now() + 1).toString(),
        timestamp: Date.now(),
        image: responseImage
      };
      
      const finalHistoryMsgs = [...newHistoryMsgs, assistantMsg];
      setMessages(finalHistoryMsgs);
      
      // Save final state to project
      if (activeId) {
        saveProjectState(activeId, finalHistoryMsgs, generatedCode, newCodeHistory, newHistoryIndex);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong");
      const errorMsg: Message = {
        role: 'assistant',
        content: "Sorry, I encountered an error. Please try again.",
        id: (Date.now() + 1).toString(),
        timestamp: Date.now()
      };
      const errorHistory = [...newHistoryMsgs, errorMsg];
      setMessages(errorHistory);
      if (activeId) {
        saveProjectState(activeId, errorHistory, currentCode, codeHistory, historyIndex);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualCodeChange = useRef((newCode: string) => {});
  
  // Debounced Manual Edit Handler
  useEffect(() => {
    const timeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };

    handleManualCodeChange.current = (newCode: string) => {
        // Immediate update to local state for responsiveness
        setCurrentCode(newCode);

        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        
        timeoutRef.current = setTimeout(() => {
            const newHistory = pushToHistory(newCode);
            const newIndex = newHistory.length - 1;
            if (currentProjectId) {
                saveProjectState(currentProjectId, messages, newCode, newHistory, newIndex);
            }
        }, 1000); // 1s debounce for history save
    };
    
    return () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }
  }, [messages, currentProjectId, currentCode, codeHistory, historyIndex]);


  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const prevCode = reconstructCode(codeHistory, newIndex);
      setCurrentCode(prevCode);
      setHistoryIndex(newIndex);
      if (currentProjectId) {
        saveProjectState(currentProjectId, messages, prevCode, codeHistory, newIndex);
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < codeHistory.length - 1) {
      const newIndex = historyIndex + 1;
      const nextCode = reconstructCode(codeHistory, newIndex);
      setCurrentCode(nextCode);
      setHistoryIndex(newIndex);
      if (currentProjectId) {
        saveProjectState(currentProjectId, messages, nextCode, codeHistory, newIndex);
      }
    }
  };

  const handleReset = () => {
    // New Chat
    setMessages([]);
    setCurrentCode(null);
    setCurrentProjectId(null);
    setHasStarted(false);
    setError(null);
    setCurrentMode('code');
    setCodeHistory([]);
    setHistoryIndex(-1);
    setViewMode(ViewMode.PREVIEW);
  };

  const handleLoadProject = (id: string) => {
    const project = projects.find(p => p.id === id);
    if (project) {
        setCurrentProjectId(id);
        setMessages(project.messages);
        setCurrentCode(project.currentCode);
        setHasStarted(true);
        setCurrentMode('code'); // Default to code view input
        
        // Load history
        const loadedHistory = project.codeHistory || [];
        const loadedIndex = typeof project.historyIndex === 'number' ? project.historyIndex : loadedHistory.length - 1;
        
        setCodeHistory(loadedHistory);
        setHistoryIndex(loadedIndex);
        
        // Ensure current code matches history if null (legacy fix)
        if (!project.currentCode && loadedHistory.length > 0) {
            const restored = reconstructCode(loadedHistory, loadedIndex);
            setCurrentCode(restored);
        }
        setError(null);
    }
  };

  const handleDeleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setProjects(prev => prev.filter(p => p.id !== id));
    if (currentProjectId === id) {
        handleReset();
        localStorage.removeItem('lovable_active_project');
    }
  };

  const handleLogin = async () => {
    if ((window as any).aistudio) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await (window as any).aistudio.openSelectKey();
        }
    }
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('lovable_active_project');
    handleReset();
  };

  if (!isAuthenticated) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-background text-gray-100 font-sans overflow-hidden">
      <Sidebar 
        projects={projects}
        activeProjectId={currentProjectId}
        onSelectProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onNewChat={handleReset} 
        onLogout={handleLogout} 
      />
      
      <main className="flex-1 flex flex-col min-w-0">
        {!hasStarted ? (
          <Hero onStart={(prompt) => handleSendMessage(prompt, 'code')} />
        ) : (
          <div className="flex flex-1 h-full overflow-hidden flex-col md:flex-row">
            {/* Chat Panel */}
            <div className="w-full md:w-[400px] lg:w-[450px] flex-shrink-0 h-[40%] md:h-full border-b md:border-b-0 md:border-r border-white/5">
              <ChatInterface 
                messages={messages} 
                onSendMessage={handleSendMessage}
                isLoading={isLoading}
                currentMode={currentMode}
                onModeChange={setCurrentMode}
                onViewPreview={() => setViewMode(ViewMode.PREVIEW)}
              />
            </div>
            
            {/* Preview Panel */}
            <div className="flex-1 h-[60%] md:h-full min-w-0 bg-[#0c0c0e]">
              <PreviewPane 
                code={currentCode} 
                isLoading={isLoading && currentMode === 'code'} 
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={historyIndex > 0}
                canRedo={historyIndex < codeHistory.length - 1}
                onCodeChange={(code) => handleManualCodeChange.current(code)}
                error={error}
              />
            </div>
          </div>
        )}
      </main>

      {/* Global Error Toast */}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded-lg shadow-lg backdrop-blur-md max-w-sm z-50 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
            <span className="text-sm font-medium">{error}</span>
            <button onClick={() => setError(null)} className="ml-auto hover:text-red-400">✕</button>
        </div>
      )}
    </div>
  );
};

export default App;
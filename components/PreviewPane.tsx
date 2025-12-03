import React, { useEffect, useRef, useState } from 'react';
import { ViewMode } from '../types';
import { Code, Eye, RefreshCw, Smartphone, Monitor, Tablet, RotateCcw, RotateCw, AlertTriangle } from 'lucide-react';

interface PreviewPaneProps {
  code: string | null;
  isLoading: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onCodeChange?: (newCode: string) => void;
  error?: string | null;
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({ 
  code, 
  isLoading,
  viewMode,
  onViewModeChange,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onCodeChange,
  error
}) => {
  const [dimensions, setDimensions] = useState({ width: '100%', height: '100%' });
  const [editableCode, setEditableCode] = useState(code || '');
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [key, setKey] = useState(0); // Force re-render of iframe

  // Sync internal editable state with prop code when it changes externally
  useEffect(() => {
    setEditableCode(code || '');
  }, [code]);

  useEffect(() => {
    if (code && iframeRef.current) {
      setKey(prev => prev + 1);
    }
  }, [code]);

  const handlePreset = (w: string, h: string) => {
    setDimensions({ width: w, height: h });
  };

  const handleCodeEdit = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newCode = e.target.value;
    setEditableCode(newCode);
    onCodeChange?.(newCode);
  };

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-red-400 bg-[#0c0c0e] p-4 text-center">
         <div className="p-4 bg-red-500/10 rounded-full mb-4">
             <AlertTriangle className="w-8 h-8" />
         </div>
         <h3 className="text-lg font-medium text-red-200 mb-2">Generation Failed</h3>
         <p className="text-sm opacity-80 max-w-md">{error}</p>
      </div>
    );
  }

  if (!code && !isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-gray-500 bg-[#0c0c0e]">
        <div className="w-16 h-16 rounded-2xl bg-surfaceHighlight flex items-center justify-center mb-4 border border-white/5">
          <Code className="w-8 h-8 opacity-50" />
        </div>
        <h3 className="text-lg font-medium text-gray-300">No code generated yet</h3>
        <p className="text-sm max-w-xs text-center mt-2 opacity-60">Start a chat to generate your first application preview.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#0c0c0e]">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-surface gap-4 overflow-x-auto">
        <div className="flex bg-surfaceHighlight rounded-lg p-1 flex-shrink-0">
          <button
            onClick={() => onViewModeChange(ViewMode.PREVIEW)}
            className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              viewMode === ViewMode.PREVIEW 
                ? 'bg-surface text-white shadow-sm' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5 mr-2" />
            Preview
          </button>
          <button
            onClick={() => onViewModeChange(ViewMode.CODE)}
            className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              viewMode === ViewMode.CODE 
                ? 'bg-surface text-white shadow-sm' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Code className="w-3.5 h-3.5 mr-2" />
            Code
          </button>
        </div>

        <div className="flex items-center gap-3">
             <div className="flex items-center gap-1 mr-2">
                <button
                  onClick={onUndo}
                  disabled={!canUndo}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-surfaceHighlight rounded transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Undo"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={onRedo}
                  disabled={!canRedo}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-surfaceHighlight rounded transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Redo"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
             </div>

             {viewMode === ViewMode.PREVIEW && (
              <>
                 <div className="flex items-center gap-2 bg-surfaceHighlight rounded-lg px-2 py-1 border border-white/5">
                    <input 
                      type="text" 
                      value={dimensions.width}
                      onChange={(e) => setDimensions(prev => ({...prev, width: e.target.value}))}
                      className="w-16 bg-transparent text-xs text-white placeholder-gray-500 text-center focus:outline-none"
                      placeholder="Width"
                    />
                    <span className="text-gray-500 text-xs">×</span>
                    <input 
                      type="text" 
                      value={dimensions.height}
                      onChange={(e) => setDimensions(prev => ({...prev, height: e.target.value}))}
                      className="w-16 bg-transparent text-xs text-white placeholder-gray-500 text-center focus:outline-none"
                      placeholder="Height"
                    />
                 </div>

                 <div className="h-4 w-px bg-white/10 mx-1"></div>

                 <div className="flex items-center gap-1">
                    <button
                      onClick={() => handlePreset('375px', '100%')}
                      className={`p-1.5 rounded hover:bg-surfaceHighlight transition-colors ${dimensions.width === '375px' ? 'text-primary bg-surfaceHighlight' : 'text-gray-400'}`}
                      title="Mobile (375px)"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handlePreset('768px', '100%')}
                      className={`p-1.5 rounded hover:bg-surfaceHighlight transition-colors ${dimensions.width === '768px' ? 'text-primary bg-surfaceHighlight' : 'text-gray-400'}`}
                      title="Tablet (768px)"
                    >
                      <Tablet className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handlePreset('100%', '100%')}
                      className={`p-1.5 rounded hover:bg-surfaceHighlight transition-colors ${dimensions.width === '100%' ? 'text-primary bg-surfaceHighlight' : 'text-gray-400'}`}
                      title="Desktop (100%)"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                 </div>

                <div className="w-px h-4 bg-white/10 mx-1"></div>
                
                <button
                  onClick={() => setKey(prev => prev + 1)}
                  className="p-1.5 text-gray-400 hover:text-white hover:bg-surfaceHighlight rounded transition-colors"
                  title="Reload Preview"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </>
             )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 relative overflow-hidden bg-[#0c0c0e] flex justify-center items-center p-4">
        {viewMode === ViewMode.PREVIEW ? (
          <div 
            className="transition-all duration-300 ease-in-out bg-white shadow-2xl relative"
            style={{ 
              width: dimensions.width, 
              height: dimensions.height,
              maxWidth: '100%',
              maxHeight: '100%',
              border: dimensions.width === '100%' && dimensions.height === '100%' ? 'none' : '1px solid #333'
            }}
          >
            <iframe
              key={key}
              srcDoc={code || ''}
              title="Preview"
              className="w-full h-full border-none"
              sandbox="allow-scripts allow-forms allow-same-origin allow-modals"
            />
             {isLoading && (
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-2"></div>
                  <span className="text-sm font-medium text-white">Updating preview...</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full overflow-hidden bg-[#1e1e1e]">
            <textarea
                value={editableCode}
                onChange={handleCodeEdit}
                className="w-full h-full bg-[#1e1e1e] text-gray-300 font-mono text-sm p-4 resize-none focus:outline-none custom-scrollbar"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                placeholder="// Enter your code here..."
            />
          </div>
        )}
      </div>
    </div>
  );
};
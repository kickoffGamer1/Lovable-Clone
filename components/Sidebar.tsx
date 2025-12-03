
import React from 'react';
import { Plus, MessageSquare, Settings, Github, LayoutGrid, LogOut, Trash2 } from 'lucide-react';
import { Project } from '../types';

interface SidebarProps {
    projects: Project[];
    activeProjectId: string | null;
    onSelectProject: (id: string) => void;
    onDeleteProject: (id: string, e: React.MouseEvent) => void;
    onNewChat: () => void;
    onLogout: () => void;
    user?: { name: string; email: string };
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    projects,
    activeProjectId,
    onSelectProject,
    onDeleteProject,
    onNewChat, 
    onLogout, 
    user = { name: 'Demo User', email: 'user@example.com' } 
}) => {
  return (
    <div className="w-64 bg-background border-r border-white/5 flex flex-col h-full hidden md:flex font-sans">
      <div className="p-4">
        <div className="flex items-center gap-2 mb-6 px-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <LayoutGrid className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">LovableClone</span>
        </div>
        
        <button 
            onClick={onNewChat}
            className="w-full flex items-center gap-2 px-3 py-2 bg-primary hover:bg-primaryHover text-white rounded-lg transition-colors text-sm font-medium shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      <div className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar">
        <div className="text-xs font-semibold text-gray-500 px-3 py-2 uppercase tracking-wider">
          Recent Projects
        </div>
        
        {projects.length === 0 ? (
           <div className="px-3 py-4 text-center">
             <p className="text-xs text-gray-600">No projects yet.</p>
           </div>
        ) : (
          projects.map((project) => (
            <button 
              key={project.id}
              onClick={() => onSelectProject(project.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg transition-all text-sm group ${
                activeProjectId === project.id 
                  ? 'bg-surfaceHighlight text-white shadow-inner' 
                  : 'text-gray-400 hover:text-white hover:bg-surfaceHighlight/50'
              }`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageSquare className={`w-4 h-4 flex-shrink-0 ${activeProjectId === project.id ? 'text-primary' : 'text-gray-500'}`} />
                <span className="truncate text-left">{project.name}</span>
              </div>
              
              <div 
                onClick={(e) => onDeleteProject(project.id, e)}
                className={`p-1 rounded hover:bg-red-500/20 hover:text-red-400 transition-colors ${activeProjectId === project.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                title="Delete project"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </div>
            </button>
          ))
        )}
      </div>

      <div className="p-4 border-t border-white/5 space-y-2">
        <button className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-surfaceHighlight rounded-lg transition-colors text-sm">
          <Github className="w-4 h-4" />
          GitHub
        </button>
        <button className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-surfaceHighlight rounded-lg transition-colors text-sm">
          <Settings className="w-4 h-4" />
          Settings
        </button>

        <div className="pt-2 mt-2 border-t border-white/5">
            <div className="flex items-center gap-3 px-3 py-2 mb-1 rounded-lg hover:bg-surfaceHighlight/50 transition-colors cursor-pointer group">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white shadow-inner">
                    {user.name.charAt(0)}
                </div>
                <div className="flex-1 overflow-hidden">
                    <div className="text-sm font-medium text-white truncate group-hover:text-primary transition-colors">{user.name}</div>
                    <div className="text-xs text-gray-500 truncate">{user.email}</div>
                </div>
            </div>
            <button 
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-3 py-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors text-sm"
            >
                <LogOut className="w-4 h-4" />
                Sign Out
            </button>
        </div>
      </div>
    </div>
  );
};

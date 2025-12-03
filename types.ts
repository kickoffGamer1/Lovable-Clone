
export interface Message {
  role: 'user' | 'assistant';
  content: string;
  id: string;
  timestamp: number;
  image?: string; // For displaying generated/edited images
}

export interface ProjectState {
  messages: Message[];
  currentCode: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface HistoryItem {
  type: 'full' | 'patch';
  content: string;
  timestamp: number;
}

export interface Project {
  id: string;
  name: string;
  messages: Message[];
  currentCode: string | null;
  createdAt: number;
  codeHistory: HistoryItem[];
  historyIndex: number;
}

export enum ViewMode {
  PREVIEW = 'PREVIEW',
  CODE = 'CODE'
}

export type AppMode = 'code' | 'chat' | 'image';

export type ImageSize = '1K' | '2K' | '4K';
export type AspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';

export interface ImageGenerationConfig {
  size: ImageSize;
  aspectRatio: AspectRatio;
}
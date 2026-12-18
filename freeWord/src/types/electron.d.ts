import type { JSONContent } from '@tiptap/core';

export interface HistoryEntry {
  path: string;
  name: string;
  size: number;
  openedAt: number;
}

export interface OpenDocxResult {
  name: string;
  path: string;
  html: string;
  warnings: number;
  error?: string;
}

export interface SaveDocxResult {
  success: boolean;
  canceled?: boolean;
  filePath?: string;
  name?: string;
  error?: string;
}

export interface ElectronAPI {
  openDocx: () => Promise<OpenDocxResult | null>;
  saveDocx: (payload: { json: JSONContent; name: string; saveAs: boolean }) => Promise<SaveDocxResult>;
  newDoc: () => Promise<boolean>;
  openPath: (filePath: string) => Promise<OpenDocxResult>;
  getHistory: () => Promise<HistoryEntry[]>;
  removeHistory: (filePath: string) => Promise<HistoryEntry[]>;
  clearHistory: () => Promise<HistoryEntry[]>;
  onMenuAction: (callback: (action: 'new' | 'open' | 'save' | 'saveAs') => void) => void;
  removeMenuListeners: () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};

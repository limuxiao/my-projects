import { contextBridge, ipcRenderer } from 'electron';
import type { JSONContent } from './types';

const actions = ['new', 'open', 'save', 'saveAs'] as const;
type MenuAction = (typeof actions)[number];

contextBridge.exposeInMainWorld('electronAPI', {
  openDocx: () => ipcRenderer.invoke('dialog:openDocx'),
  saveDocx: (payload: { json: JSONContent; name: string; saveAs: boolean }) =>
    ipcRenderer.invoke('dialog:saveDocx', payload),
  newDoc: () => ipcRenderer.invoke('doc:new'),
  openPath: (filePath: string) => ipcRenderer.invoke('doc:openPath', filePath),
  getHistory: () => ipcRenderer.invoke('history:list'),
  removeHistory: (filePath: string) => ipcRenderer.invoke('history:remove', filePath),
  clearHistory: () => ipcRenderer.invoke('history:clear'),
  onMenuAction: (callback: (action: MenuAction) => void) => {
    actions.forEach((action) => {
      ipcRenderer.on(`menu:${action}`, () => callback(action));
    });
  },
  removeMenuListeners: () => {
    actions.forEach((action) => {
      ipcRenderer.removeAllListeners(`menu:${action}`);
    });
  },
});

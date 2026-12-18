"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const actions = ['new', 'open', 'save', 'saveAs'];
electron_1.contextBridge.exposeInMainWorld('electronAPI', {
    openDocx: () => electron_1.ipcRenderer.invoke('dialog:openDocx'),
    saveDocx: (payload) => electron_1.ipcRenderer.invoke('dialog:saveDocx', payload),
    newDoc: () => electron_1.ipcRenderer.invoke('doc:new'),
    openPath: (filePath) => electron_1.ipcRenderer.invoke('doc:openPath', filePath),
    getHistory: () => electron_1.ipcRenderer.invoke('history:list'),
    removeHistory: (filePath) => electron_1.ipcRenderer.invoke('history:remove', filePath),
    clearHistory: () => electron_1.ipcRenderer.invoke('history:clear'),
    onMenuAction: (callback) => {
        actions.forEach((action) => {
            electron_1.ipcRenderer.on(`menu:${action}`, () => callback(action));
        });
    },
    removeMenuListeners: () => {
        actions.forEach((action) => {
            electron_1.ipcRenderer.removeAllListeners(`menu:${action}`);
        });
    },
});

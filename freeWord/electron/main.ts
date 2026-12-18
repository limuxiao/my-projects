import { app, BrowserWindow, ipcMain, dialog, Menu } from 'electron';
import type { MenuItemConstructorOptions, IpcMainInvokeEvent } from 'electron';
import * as path from 'path';
import * as fs from 'fs/promises';
import type { JSONContent } from './types';
import { htmlFromDocx, bufferFromJson } from './docxHandler';
import * as history from './history';

let mainWindow: BrowserWindow | null = null;
let currentFilePath: string | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'FreeWord',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (!app.isPackaged) {
    void mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function buildMenu() {
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'FreeWord',
      submenu: [
        { role: 'about', label: '关于 FreeWord' },
        { type: 'separator' },
        { role: 'hide', label: '隐藏 FreeWord' },
        { role: 'hideOthers', label: '隐藏其他' },
        { role: 'unhide', label: '显示全部' },
        { type: 'separator' },
        { role: 'quit', label: '退出 FreeWord' },
      ],
    },
    {
      label: '文件',
      submenu: [
        { label: '新建', accelerator: 'CmdOrCtrl+N', click: () => mainWindow?.webContents.send('menu:new') },
        { label: '打开...', accelerator: 'CmdOrCtrl+O', click: () => mainWindow?.webContents.send('menu:open') },
        { type: 'separator' },
        { label: '保存', accelerator: 'CmdOrCtrl+S', click: () => mainWindow?.webContents.send('menu:save') },
        { label: '另存为...', accelerator: 'CmdOrCtrl+Shift+S', click: () => mainWindow?.webContents.send('menu:saveAs') },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { role: 'togglefullscreen', label: '切换全屏' },
        { role: 'resetZoom', label: '重置缩放' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
      ],
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '开发者工具',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => mainWindow?.webContents.toggleDevTools(),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  createWindow();
  buildMenu();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// ---- 打开 docx：选择文件 → 解析为 HTML ----
ipcMain.handle('dialog:openDocx', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: '打开 Word 文档',
    filters: [
      { name: 'Word 文档', extensions: ['docx'] },
      { name: '所有文件', extensions: ['*'] },
    ],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  try {
    const { html, messages } = await htmlFromDocx(filePath);
    currentFilePath = filePath;
    await history.add(filePath, path.basename(filePath));
    return {
      name: path.basename(filePath),
      path: filePath,
      html,
      warnings: messages?.length || 0,
    };
  } catch (err) {
    return { error: errMessage(err) };
  }
});

// ---- 保存 docx：JSON → Buffer → 写文件 ----
ipcMain.handle('dialog:saveDocx', async (
  _event: IpcMainInvokeEvent,
  payload: { json: JSONContent; name: string; saveAs: boolean }
) => {
  const { json, name, saveAs } = payload;
  try {
    let filePath = currentFilePath;

    if (saveAs || !filePath) {
      const result = await dialog.showSaveDialog(mainWindow!, {
        title: '保存 Word 文档',
        defaultPath: name || '未命名文档.docx',
        filters: [{ name: 'Word 文档', extensions: ['docx'] }],
      });
      if (result.canceled || !result.filePath) return { success: false, canceled: true };
      filePath = result.filePath;
    }

    if (!filePath.endsWith('.docx')) filePath += '.docx';

    const buffer = await bufferFromJson(json);
    await fs.writeFile(filePath, buffer);
    currentFilePath = filePath;
    await history.add(filePath, path.basename(filePath));
    return { success: true, filePath, name: path.basename(filePath) };
  } catch (err) {
    return { success: false, error: errMessage(err) };
  }
});

// ---- 新建文档时清空当前路径 ----
ipcMain.handle('doc:new', () => {
  currentFilePath = null;
  return true;
});

// ---- 打开指定路径的文档（从历史记录点击） ----
ipcMain.handle('doc:openPath', async (_event: IpcMainInvokeEvent, filePath: string) => {
  try {
    const { html, messages } = await htmlFromDocx(filePath);
    currentFilePath = filePath;
    await history.add(filePath, path.basename(filePath));
    return {
      name: path.basename(filePath),
      path: filePath,
      html,
      warnings: messages?.length || 0,
    };
  } catch (err) {
    return { error: errMessage(err) };
  }
});

// ---- 历史记录相关 ----
ipcMain.handle('history:list', async () => history.list());
ipcMain.handle('history:remove', async (_event: IpcMainInvokeEvent, filePath: string) => history.remove(filePath));
ipcMain.handle('history:clear', async () => history.clear());

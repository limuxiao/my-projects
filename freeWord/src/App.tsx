import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import { Extension } from '@tiptap/core';
import { FileText, Check, AlertCircle, ArrowLeft } from 'lucide-react';
import Ribbon from './components/Ribbon';
import HomePage from './components/HomePage';
import type { HistoryEntry } from './types/electron';

type ViewMode = 'home' | 'editor';
type TabKey = 'home' | 'insert' | 'layout';

const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return { types: ['textStyle'] };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.fontSize?.replace('pt', '') || null,
            renderHTML: (attributes: Record<string, unknown>) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}pt` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize: (fontSize: string) => ({ commands }) => commands.setMark('textStyle', { fontSize }),
    };
  },
});

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [fileName, setFileName] = useState('未命名文档');
  const [isModified, setIsModified] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [zoom, setZoom] = useState(1);
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [status, setStatus] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [search, setSearch] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4] } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      FontFamily,
      FontSize,
      Color,
      Highlight.configure({ multicolor: true }),
      Image.configure({ inline: false, allowBase64: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: '<h1>欢迎使用 FreeWord</h1><p>这是一个轻量级的 Word 文档查看和编辑器。</p><p>你可以：</p><ul><li>打开已有的 .docx 文档</li><li>编辑文字、设置格式和样式</li><li>插入表格、图片和链接</li><li>保存为 .docx 文件</li></ul>',
    editorProps: {
      attributes: { class: 'document-editor' },
    },
    onUpdate: ({ editor }: { editor: Editor }) => {
      setIsModified(true);
      const text = editor.getText();
      setCharCount(text.length);
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
    },
    onCreate: ({ editor }: { editor: Editor }) => {
      const text = editor.getText();
      setCharCount(text.length);
      setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0);
    },
  });

  const loadHistory = useCallback(async () => {
    if (!window.electronAPI?.getHistory) return;
    const list = await window.electronAPI.getHistory();
    setHistory(list || []);
  }, []);

  useEffect(() => {
    if (view === 'home') loadHistory();
  }, [view, loadHistory]);

  const handleNew = useCallback(async () => {
    if (isModified && !window.confirm('当前文档有未保存的修改，确定要新建吗？')) return;
    await window.electronAPI?.newDoc?.();
    editor?.commands.clearContent();
    editor?.commands.setContent('<p></p>');
    setFileName('未命名文档');
    setIsModified(false);
    setStatus('已新建文档');
    setView('editor');
  }, [editor, isModified]);

  const handleOpen = useCallback(async () => {
    if (!window.electronAPI?.openDocx) {
      setStatus('请在 Electron 环境中使用文件功能');
      return;
    }
    if (isModified && !window.confirm('当前文档有未保存的修改，确定要打开新文档吗？')) return;

    const result = await window.electronAPI.openDocx();
    if (!result || result.error) {
      const msg = result?.error || '未知错误';
      setStatus(`打开失败：${msg}`);
      window.alert(`无法打开文档：${msg}`);
      return;
    }

    editor?.commands.setContent(result.html || '<p></p>');
    setFileName(result.name);
    setIsModified(false);
    setStatus(`已打开 ${result.name}${result.warnings ? `（${result.warnings} 个格式提示）` : ''}`);
    setView('editor');
  }, [editor, isModified]);

  const handleOpenPath = useCallback(async (filePath: string) => {
    if (!window.electronAPI?.openPath) return;
    const result = await window.electronAPI.openPath(filePath);
    if (result.error) {
      window.alert(`无法打开文档：${result.error}`);
      loadHistory();
      return;
    }
    editor?.commands.setContent(result.html || '<p></p>');
    setFileName(result.name);
    setIsModified(false);
    setStatus(`已打开 ${result.name}${result.warnings ? `（${result.warnings} 个格式提示）` : ''}`);
    setView('editor');
  }, [editor, loadHistory]);

  const handleRemoveHistory = useCallback(async (filePath: string) => {
    if (!window.electronAPI?.removeHistory) return;
    await window.electronAPI.removeHistory(filePath);
    loadHistory();
  }, [loadHistory]);

  const handleClearHistory = useCallback(async () => {
    if (!window.confirm('确定要清空所有历史记录吗？')) return;
    if (!window.electronAPI?.clearHistory) return;
    await window.electronAPI.clearHistory();
    loadHistory();
  }, [loadHistory]);

  const handleBackHome = useCallback(() => {
    if (isModified && !window.confirm('当前文档有未保存的修改，确定要返回首页吗？')) return;
    setView('home');
  }, [isModified]);

  const handleSave = useCallback(async (saveAs = false) => {
    if (!window.electronAPI?.saveDocx) {
      setStatus('请在 Electron 环境中使用保存功能');
      return;
    }
    const json = editor?.getJSON();
    if (!json) return;

    const name = fileName.endsWith('.docx') ? fileName : `${fileName}.docx`;
    const result = await window.electronAPI.saveDocx({ json, name, saveAs });
    if (result.success) {
      setFileName(result.name || fileName);
      setIsModified(false);
      setStatus(`已保存 ${result.name || fileName}`);
    } else if (!result.canceled) {
      setStatus(`保存失败：${result.error}`);
      window.alert(`保存失败：${result.error}`);
    }
  }, [editor, fileName]);

  useEffect(() => {
    if (!window.electronAPI?.onMenuAction) return;
    window.electronAPI.onMenuAction((action) => {
      if (action === 'new') handleNew();
      else if (action === 'open') handleOpen();
      else if (action === 'save' && view === 'editor') handleSave(false);
      else if (action === 'saveAs' && view === 'editor') handleSave(true);
    });
    return () => window.electronAPI?.removeMenuListeners?.();
  }, [handleNew, handleOpen, handleSave, view]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (detail === 0) setZoom(1);
      else setZoom((z) => Math.min(2, Math.max(0.5, Math.round((z + detail) * 10) / 10)));
    };
    window.addEventListener('fw-zoom', handler);
    return () => window.removeEventListener('fw-zoom', handler);
  }, []);

  const handleInsertImage = () => imageInputRef.current?.click();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result;
      if (typeof src === 'string') {
        editor?.chain().focus().setImage({ src, alt: file.name }).run();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleInsertLink = () => {
    const previous = (editor?.getAttributes('link').href as string) || '';
    const url = window.prompt('请输入链接地址：', previous);
    if (url === null) return;
    if (url === '') {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  if (view === 'home') {
    return (
      <div className="app">
        <HomePage
          history={history}
          search={search}
          onSearchChange={setSearch}
          onOpenPath={handleOpenPath}
          onOpen={handleOpen}
          onNew={handleNew}
          onRemove={handleRemoveHistory}
          onClear={handleClearHistory}
        />
      </div>
    );
  }

  return (
    <div className="app">
      <div className="titlebar">
        <div className="titlebar-left">
          <button className="back-btn" onClick={handleBackHome} title="返回首页"><ArrowLeft size={16} /></button>
          <span className="app-logo">W</span>
          <span className="doc-name">{fileName}</span>
          {isModified && <span className="modified-dot" title="有未保存的修改">●</span>}
        </div>
        <div className="titlebar-actions">
          <button className="save-btn" onClick={() => handleSave(false)} title="保存 ⌘S">保存</button>
        </div>
      </div>

      <Ribbon
        editor={editor}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onNewDoc={handleNew}
        onOpenDoc={handleOpen}
        onSave={() => handleSave(false)}
        onSaveAs={() => handleSave(true)}
        onInsertImage={handleInsertImage}
        onInsertLink={handleInsertLink}
      />

      <div className="workspace">
        <div className="page-shadow">
          <div className="page" style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}>
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      <div className="statusbar">
        <div className="status-left">
          <FileText size={13} />
          <span>{fileName}</span>
          {isModified ? (
            <span className="status-modified"><AlertCircle size={12} /> 未保存</span>
          ) : (
            <span className="status-saved"><Check size={12} /> 已保存</span>
          )}
        </div>
        <div className="status-right">
          <span>{status}</span>
          <span className="status-sep" />
          <span>字数: {wordCount}</span>
          <span>字符: {charCount}</span>
          <span className="status-sep" />
          <span>{Math.round(zoom * 100)}%</span>
        </div>
      </div>

      <input ref={imageInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />
    </div>
  );
}

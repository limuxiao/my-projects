import React from 'react';
import type { Editor } from '@tiptap/react';
import {
  FilePlus2, FolderOpen, Save,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Outdent, Indent,
  Table2, Image as ImageIcon, Link2, Minus, Quote,
  Palette, Highlighter,
} from 'lucide-react';

type TabKey = 'home' | 'insert' | 'layout';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'home', label: '开始' },
  { key: 'insert', label: '插入' },
  { key: 'layout', label: '视图' },
];

const FONTS = ['Arial', '宋体', '黑体', '微软雅黑', 'Times New Roman', 'Georgia', 'Courier New'];
const FONT_SIZES = ['12', '14', '16', '18', '20', '24', '28', '32', '36', '48', '72'];
const COLORS = ['#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#1A1A1A', '#808080'];

interface ColorPickerProps {
  onChange: (color: string) => void;
  type?: 'color' | 'highlight';
}

function ColorPicker({ onChange, type = 'color' }: ColorPickerProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="color-picker-wrap">
      <button
        className="ribbon-btn"
        onClick={() => setOpen(!open)}
        title={type === 'highlight' ? '突出显示' : '字体颜色'}
      >
        {type === 'highlight' ? <Highlighter size={17} /> : <Palette size={17} />}
        <span className="color-bar" style={{ background: type === 'highlight' ? '#FFFF00' : '#000000' }} />
      </button>
      {open && (
        <div className="color-menu">
          {COLORS.map((c) => (
            <button key={c} className="color-swatch" style={{ background: c }} onClick={() => { onChange(c); setOpen(false); }} title={c} />
          ))}
        </div>
      )}
    </div>
  );
}

interface RibbonProps {
  editor: Editor | null;
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  onNewDoc: () => void;
  onOpenDoc: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onInsertImage: () => void;
  onInsertLink: () => void;
}

export default function Ribbon({
  editor, activeTab, onTabChange, onNewDoc, onOpenDoc, onSave, onSaveAs, onInsertImage, onInsertLink,
}: RibbonProps) {
  if (!editor) return null;

  const fontFamily = (editor.getAttributes('textStyle').fontFamily as string) || 'Arial';
  const fontSize = (editor.getAttributes('textStyle').fontSize as string) || '12';
  const isActive = (name: string | Record<string, unknown>, attrs?: Record<string, unknown>) =>
    editor.isActive(name as never, attrs as never);

  return (
    <div className="ribbon">
      <div className="ribbon-tabs">
        {TABS.map((tab) => (
          <button key={tab.key} className={activeTab === tab.key ? 'active' : ''} onClick={() => onTabChange(tab.key)}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="ribbon-content">
        {activeTab === 'home' && (
          <>
            <div className="ribbon-group">
              <div className="group-buttons">
                <button className="ribbon-btn large" onClick={onNewDoc} title="新建"><FilePlus2 size={20} /><span>新建</span></button>
                <button className="ribbon-btn large" onClick={onOpenDoc} title="打开"><FolderOpen size={20} /><span>打开</span></button>
                <button className="ribbon-btn large" onClick={onSave} onContextMenu={(e) => { e.preventDefault(); onSaveAs(); }} title="保存（右键另存为）"><Save size={20} /><span>保存</span></button>
              </div>
              <div className="group-label">文件</div>
            </div>

            <div className="ribbon-divider" />

            <div className="ribbon-group">
              <div className="group-buttons">
                <button className={`ribbon-btn text-btn ${isActive('bold') ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleBold().run()} title="加粗 ⌘B"><strong>B</strong></button>
                <button className={`ribbon-btn text-btn ${isActive('italic') ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleItalic().run()} title="斜体 ⌘I"><em>I</em></button>
                <button className={`ribbon-btn text-btn ${isActive('underline') ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleUnderline().run()} title="下划线 ⌘U"><u>U</u></button>
                <button className={`ribbon-btn text-btn ${isActive('strike') ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleStrike().run()} title="删除线"><s>S</s></button>
              </div>
              <div className="group-label">字体格式</div>
            </div>

            <div className="ribbon-divider" />

            <div className="ribbon-group">
              <div className="font-controls">
                <select value={fontFamily} onChange={(e) => editor.chain().focus().setFontFamily(e.target.value).run()} className="font-select" title="字体">
                  {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <select value={fontSize} onChange={(e) => editor.chain().focus().setFontSize(e.target.value).run()} className="size-select" title="字号">
                  {FONT_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="group-buttons">
                <ColorPicker onChange={(c) => editor.chain().focus().setColor(c).run()} />
                <ColorPicker type="highlight" onChange={(c) => editor.chain().focus().toggleHighlight({ color: c }).run()} />
              </div>
              <div className="group-label">字体</div>
            </div>

            <div className="ribbon-divider" />

            <div className="ribbon-group">
              <div className="group-buttons">
                <button className={`ribbon-btn ${isActive({ textAlign: 'left' }) ? 'active' : ''}`} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="左对齐"><AlignLeft size={17} /></button>
                <button className={`ribbon-btn ${isActive({ textAlign: 'center' }) ? 'active' : ''}`} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="居中对齐"><AlignCenter size={17} /></button>
                <button className={`ribbon-btn ${isActive({ textAlign: 'right' }) ? 'active' : ''}`} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="右对齐"><AlignRight size={17} /></button>
                <button className={`ribbon-btn ${isActive({ textAlign: 'justify' }) ? 'active' : ''}`} onClick={() => editor.chain().focus().setTextAlign('justify').run()} title="两端对齐"><AlignJustify size={17} /></button>
              </div>
              <div className="group-buttons">
                <button className={`ribbon-btn ${isActive('bulletList') ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleBulletList().run()} title="项目符号"><List size={17} /></button>
                <button className={`ribbon-btn ${isActive('orderedList') ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="编号"><ListOrdered size={17} /></button>
                <button className="ribbon-btn" onClick={() => editor.chain().focus().liftListItem('listItem').run()} title="减少缩进"><Outdent size={17} /></button>
                <button className="ribbon-btn" onClick={() => editor.chain().focus().sinkListItem('listItem').run()} title="增加缩进"><Indent size={17} /></button>
              </div>
              <div className="group-label">段落</div>
            </div>

            <div className="ribbon-divider" />

            <div className="ribbon-group">
              <div className="style-list">
                <button className={`style-item ${isActive('paragraph') && !isActive('heading') ? 'active' : ''}`} onClick={() => editor.chain().focus().setParagraph().run()}>正文</button>
                <button className={`style-item h1 ${isActive('heading', { level: 1 }) ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>标题 1</button>
                <button className={`style-item h2 ${isActive('heading', { level: 2 }) ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>标题 2</button>
                <button className={`style-item h3 ${isActive('heading', { level: 3 }) ? 'active' : ''}`} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>标题 3</button>
              </div>
              <div className="group-label">样式</div>
            </div>
          </>
        )}

        {activeTab === 'insert' && (
          <>
            <div className="ribbon-group">
              <div className="group-buttons">
                <button className="ribbon-btn large" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="插入表格"><Table2 size={20} /><span>表格</span></button>
                <button className="ribbon-btn large" onClick={onInsertImage} title="插入图片"><ImageIcon size={20} /><span>图片</span></button>
                <button className="ribbon-btn large" onClick={onInsertLink} title="插入链接"><Link2 size={20} /><span>链接</span></button>
              </div>
              <div className="group-label">插入</div>
            </div>
            <div className="ribbon-divider" />
            <div className="ribbon-group">
              <div className="group-buttons">
                <button className="ribbon-btn large" onClick={() => editor.chain().focus().setHorizontalRule().run()} title="分割线"><Minus size={20} /><span>分割线</span></button>
                <button className="ribbon-btn large" onClick={() => editor.chain().focus().toggleBlockquote().run()} title="引用"><Quote size={20} /><span>引用</span></button>
              </div>
              <div className="group-label">更多</div>
            </div>
          </>
        )}

        {activeTab === 'layout' && (
          <div className="ribbon-group">
            <div className="group-buttons">
              <button className="ribbon-btn large" onClick={() => window.dispatchEvent(new CustomEvent('fw-zoom', { detail: -0.1 }))} title="缩小"><span>－</span><span>缩小</span></button>
              <button className="ribbon-btn large" onClick={() => window.dispatchEvent(new CustomEvent('fw-zoom', { detail: 0.1 }))} title="放大"><span>＋</span><span>放大</span></button>
              <button className="ribbon-btn large" onClick={() => window.dispatchEvent(new CustomEvent('fw-zoom', { detail: 0 }))} title="重置"><span>100%</span></button>
            </div>
            <div className="group-label">视图缩放</div>
          </div>
        )}
      </div>
    </div>
  );
}

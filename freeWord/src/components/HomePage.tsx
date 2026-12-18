import {
  FilePlus2, FolderOpen, FileText, Trash2, Clock, Search,
  ChevronRight, Sparkles, FolderOpenDot,
} from 'lucide-react';
import type { HistoryEntry } from '../types/electron';

interface HomePageProps {
  history: HistoryEntry[];
  search: string;
  onSearchChange: (value: string) => void;
  onOpenPath: (filePath: string) => void;
  onOpen: () => void;
  onNew: () => void;
  onRemove: (filePath: string) => void;
  onClear: () => void;
}

function formatSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatTime(timestamp: number): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  if (isToday) return `今天 ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return `昨天 ${time}`;
  return `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
}

export default function HomePage({
  history, onOpenPath, onOpen, onNew, onRemove, onClear, search, onSearchChange,
}: HomePageProps) {
  const filtered = history.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="home-page">
      <aside className="home-sidebar">
        <div className="home-brand">
          <span className="home-brand-logo">W</span>
          <span>FreeWord</span>
        </div>
        <button className="home-new-btn" onClick={onNew}>
          <FilePlus2 size={18} />
          <span>新建空白文档</span>
        </button>
        <button className="home-nav-item active">
          <Clock size={17} />
          <span>最近使用</span>
        </button>
        <button className="home-nav-item" onClick={onOpen}>
          <FolderOpen size={17} />
          <span>打开其他文档</span>
        </button>
      </aside>

      <main className="home-main">
        <div className="home-topbar">
          <div className="home-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜索历史文档"
            />
          </div>
          {history.length > 0 && (
            <button className="home-clear-btn" onClick={onClear} title="清空历史">
              <Trash2 size={14} /> 清空
            </button>
          )}
        </div>

        <div className="home-content">
          <div className="home-section-title">
            <h2>最近使用</h2>
            <span className="home-count">{filtered.length} 个文档</span>
          </div>

          {filtered.length === 0 ? (
            <div className="home-empty">
              <div className="home-empty-icon"><FolderOpenDot size={48} strokeWidth={1.2} /></div>
              <h3>{search ? '没有找到匹配的文档' : '还没有打开过文档'}</h3>
              <p>{search ? '试试其他关键词' : '打开一个 .docx 文档，或新建一个空白文档开始编辑'}</p>
              <div className="home-empty-actions">
                <button className="primary" onClick={onOpen}><FolderOpen size={16} /> 打开文档</button>
                <button onClick={onNew}><FilePlus2 size={16} /> 新建文档</button>
              </div>
            </div>
          ) : (
            <div className="home-file-list">
              {filtered.map((item) => (
                <div
                  key={item.path}
                  className="home-file-item"
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenPath(item.path)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenPath(item.path);
                    }
                  }}
                >
                  <div className="file-icon"><FileText size={22} /></div>
                  <div className="file-info">
                    <div className="file-name">{item.name}</div>
                    <div className="file-path">{item.path}</div>
                  </div>
                  <div className="file-meta">
                    <span>{formatTime(item.openedAt)}</span>
                    <span>{formatSize(item.size)}</span>
                  </div>
                  <div className="file-actions">
                    <button
                      className="file-remove"
                      title="从历史中移除"
                      onClick={(e) => { e.stopPropagation(); onRemove(item.path); }}
                    >
                      <Trash2 size={15} />
                    </button>
                    <ChevronRight size={16} className="file-chevron" />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="home-tip">
            <Sparkles size={14} />
            <span>提示：所有历史记录仅保存在本机，不会上传到任何服务器</span>
          </div>
        </div>
      </main>
    </div>
  );
}

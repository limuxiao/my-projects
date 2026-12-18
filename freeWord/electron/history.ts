import * as path from 'path';
import * as fs from 'fs/promises';
import { app } from 'electron';

export interface HistoryEntry {
  path: string;
  name: string;
  size: number;
  openedAt: number;
}

const MAX_HISTORY = 50;
let cache: HistoryEntry[] | null = null;

function getHistoryPath(): string {
  return path.join(app.getPath('userData'), 'history.json');
}

async function load(): Promise<HistoryEntry[]> {
  if (cache) return cache;
  try {
    const data = await fs.readFile(getHistoryPath(), 'utf-8');
    const parsed = JSON.parse(data);
    cache = Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch (err) {
    cache = [];
  }
  return cache;
}

async function persist(): Promise<void> {
  try {
    await fs.writeFile(getHistoryPath(), JSON.stringify(cache, null, 2), 'utf-8');
  } catch (err) {
    console.error('保存历史记录失败:', err);
  }
}

/** 添加或更新一条记录，返回更新后的列表 */
export async function add(filePath: string, name?: string): Promise<HistoryEntry[]> {
  const list = await load();
  const now = Date.now();

  let size = 0;
  try {
    const stat = await fs.stat(filePath);
    size = stat.size;
  } catch (err) {
    // 文件可能已被删除，忽略
  }

  const existingIndex = list.findIndex((item) => item.path === filePath);
  const entry: HistoryEntry = {
    path: filePath,
    name: name || path.basename(filePath),
    size,
    openedAt: now,
  };

  if (existingIndex >= 0) {
    list.splice(existingIndex, 1);
  }
  list.unshift(entry);

  if (list.length > MAX_HISTORY) {
    list.length = MAX_HISTORY;
  }

  cache = list;
  await persist();
  return list;
}

/** 获取历史列表（按打开时间倒序） */
export async function list(): Promise<HistoryEntry[]> {
  const items = await load();
  return [...items].sort((a, b) => b.openedAt - a.openedAt);
}

/** 删除一条记录 */
export async function remove(filePath: string): Promise<HistoryEntry[]> {
  const items = await load();
  cache = items.filter((item) => item.path !== filePath);
  await persist();
  return cache;
}

/** 清空历史 */
export async function clear(): Promise<HistoryEntry[]> {
  cache = [];
  await persist();
  return cache;
}

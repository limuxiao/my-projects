"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.add = add;
exports.list = list;
exports.remove = remove;
exports.clear = clear;
const path = __importStar(require("path"));
const fs = __importStar(require("fs/promises"));
const electron_1 = require("electron");
const MAX_HISTORY = 50;
let cache = null;
function getHistoryPath() {
    return path.join(electron_1.app.getPath('userData'), 'history.json');
}
async function load() {
    if (cache)
        return cache;
    try {
        const data = await fs.readFile(getHistoryPath(), 'utf-8');
        const parsed = JSON.parse(data);
        cache = Array.isArray(parsed) ? parsed : [];
    }
    catch (err) {
        cache = [];
    }
    return cache;
}
async function persist() {
    try {
        await fs.writeFile(getHistoryPath(), JSON.stringify(cache, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('保存历史记录失败:', err);
    }
}
/** 添加或更新一条记录，返回更新后的列表 */
async function add(filePath, name) {
    const list = await load();
    const now = Date.now();
    let size = 0;
    try {
        const stat = await fs.stat(filePath);
        size = stat.size;
    }
    catch (err) {
        // 文件可能已被删除，忽略
    }
    const existingIndex = list.findIndex((item) => item.path === filePath);
    const entry = {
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
async function list() {
    const items = await load();
    return [...items].sort((a, b) => b.openedAt - a.openedAt);
}
/** 删除一条记录 */
async function remove(filePath) {
    const items = await load();
    cache = items.filter((item) => item.path !== filePath);
    await persist();
    return cache;
}
/** 清空历史 */
async function clear() {
    cache = [];
    await persist();
    return cache;
}

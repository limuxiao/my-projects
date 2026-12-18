/** Tiptap JSON 节点的轻量类型（避免主进程依赖 ESM 的 @tiptap/core） */
export interface JSONContent {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: JSONContent[];
  marks?: JSONContent[];
}

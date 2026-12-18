import '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    fontSize: {
      /** 设置字号 */
      setFontSize: (fontSize: string) => ReturnType;
    };
  }
}

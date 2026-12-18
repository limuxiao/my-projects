import * as mammoth from 'mammoth';
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  ImageRun, ExternalHyperlink, LevelFormat,
} from 'docx';
import type { JSONContent } from './types';

type DocxChild = InstanceType<typeof Paragraph> | InstanceType<typeof Table>;
type RunChild = InstanceType<typeof TextRun> | InstanceType<typeof ExternalHyperlink> | InstanceType<typeof ImageRun>;

/** 读取 docx 文件，返回 HTML */
export async function htmlFromDocx(filePath: string): Promise<{ html: string; messages: unknown[] }> {
  const result = await mammoth.convertToHtml(
    { path: filePath },
    {
      styleMap: [
        "p[style-name='Title'] => h1:fresh",
        "p[style-name='Subtitle'] => h2:fresh",
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Heading 4'] => h4:fresh",
        "p[style-name='Quote'] => blockquote:fresh",
        "p[style-name='Intense Quote'] => blockquote:fresh",
      ],
      convertImage: mammoth.images.imgElement((image) =>
        image.read().then((buffer: Buffer) => ({
          src: `data:${image.contentType};base64,${buffer.toString('base64')}`,
          alt: (image as unknown as { altText?: string }).altText || '',
        }))
      ),
    }
  );
  return { html: result.value, messages: result.messages };
}

const PAGE_WIDTH = 11906;
const MARGIN = 1440;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function hexColor(color?: string): string | undefined {
  if (!color) return undefined;
  return color.replace(/^#/, '').toUpperCase();
}

function ptToHalfPoint(pt?: string): number | undefined {
  if (!pt) return undefined;
  const num = parseFloat(pt);
  return isNaN(num) ? undefined : Math.round(num * 2);
}

interface RunOptions {
  bold?: boolean;
  italics?: boolean;
  underline?: Record<string, never>;
  strike?: boolean;
  font?: string;
  size?: number;
  color?: string;
  highlight?: 'yellow';
}

function marksToRunOptions(marks: JSONContent[] = []): RunOptions {
  const opts: RunOptions = {};
  for (const mark of marks) {
    switch (mark.type) {
      case 'bold': opts.bold = true; break;
      case 'italic': opts.italics = true; break;
      case 'underline': opts.underline = {}; break;
      case 'strike': opts.strike = true; break;
      case 'code': opts.font = 'Courier New'; break;
      case 'textStyle':
        if (mark.attrs?.fontSize) opts.size = ptToHalfPoint(String(mark.attrs.fontSize));
        if (mark.attrs?.color) opts.color = hexColor(String(mark.attrs.color));
        if (mark.attrs?.fontFamily) opts.font = String(mark.attrs.fontFamily);
        break;
      case 'highlight': opts.highlight = 'yellow' as const; break;
      default: break;
    }
  }
  return opts;
}

function inlineNodesToDocx(nodes: JSONContent[] = []): RunChild[] {
  const result: RunChild[] = [];
  for (const node of nodes) {
    if (node.type === 'text') {
      const opts = marksToRunOptions(node.marks);
      const run = new TextRun({ text: node.text, ...opts });
      const linkMark = node.marks?.find((m) => m.type === 'link');
      if (linkMark?.attrs?.href) {
        result.push(new ExternalHyperlink({ children: [run], link: linkMark.attrs.href as string }));
      } else {
        result.push(run);
      }
    } else if (node.type === 'hardBreak') {
      result.push(new TextRun({ break: 1 }));
    } else if (node.type === 'image') {
      const src = (node.attrs?.src as string) || '';
      if (src.startsWith('data:image')) {
        try {
          const mimeMatch = src.match(/^data:image\/(\w+);base64,/);
          const mime = mimeMatch ? mimeMatch[1] : 'png';
          const data = Buffer.from(src.split(',')[1], 'base64');
          const width = (node.attrs?.width as number) || 400;
          const height = (node.attrs?.height as number) || 300;
          const imageOptions = {
            type: mime === 'jpeg' ? 'jpg' : mime,
            data,
            transformation: { width, height },
            altText: {
              title: (node.attrs?.alt as string) || 'Image',
              description: (node.attrs?.alt as string) || 'Image',
              name: 'image',
            },
          };
          result.push(new ImageRun(imageOptions as ConstructorParameters<typeof ImageRun>[0]));
        } catch (e) {
          // 跳过无效图片
        }
      }
    }
  }
  return result;
}

const ALIGN_MAP: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

function getAlignment(node: JSONContent) {
  const key = node.attrs?.textAlign as string | undefined;
  return key ? ALIGN_MAP[key] || undefined : undefined;
}

function paragraphToDocx(node: JSONContent): Paragraph {
  const children = inlineNodesToDocx(node.content);
  if (children.length === 0) children.push(new TextRun(''));
  return new Paragraph({
    children,
    alignment: getAlignment(node),
    spacing: { after: 120, line: 360 },
  });
}

function headingToDocx(node: JSONContent): Paragraph {
  const level = (node.attrs?.level as number) || 1;
  const headingLevels = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3];
  const children = inlineNodesToDocx(node.content);
  if (children.length === 0) children.push(new TextRun(''));
  return new Paragraph({
    children,
    heading: headingLevels[level - 1] || HeadingLevel.HEADING_1,
    alignment: getAlignment(node),
    spacing: { before: 240, after: 120 },
  });
}

function blockquoteToDocx(node: JSONContent): Paragraph[] {
  const paragraphs = (node.content || []).map((child) =>
    new Paragraph({
      children: inlineNodesToDocx(child.content),
      alignment: getAlignment(child),
      indent: { left: 720 },
      spacing: { after: 120 },
      border: { left: { style: BorderStyle.SINGLE, size: 12, color: '999999', space: 8 } },
    })
  );
  return paragraphs.length ? paragraphs : [new Paragraph('')];
}

function listItemToDocx(node: JSONContent, reference: string, level = 0): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  for (const child of node.content || []) {
    if (child.type === 'paragraph') {
      paragraphs.push(new Paragraph({
        children: inlineNodesToDocx(child.content),
        numbering: { reference, level },
        spacing: { after: 60 },
      }));
    } else if (child.type === 'bulletList' || child.type === 'orderedList') {
      paragraphs.push(...listToDocx(child, level + 1));
    }
  }
  return paragraphs;
}

function listToDocx(node: JSONContent, level = 0): Paragraph[] {
  const reference = node.type === 'orderedList' ? 'numbered' : 'bullets';
  const paragraphs: Paragraph[] = [];
  for (const item of node.content || []) {
    paragraphs.push(...listItemToDocx(item, reference, level));
  }
  return paragraphs;
}

function tableToDocx(node: JSONContent): Table {
  const rows = (node.content || []).map((rowNode) => {
    const cells = (rowNode.content || []).map((cellNode) => {
      const paragraphs: Paragraph[] = [];
      for (const child of cellNode.content || []) {
        if (child.type === 'paragraph') {
          const runs = inlineNodesToDocx(child.content);
          paragraphs.push(new Paragraph({
            children: runs.length ? runs : [new TextRun('')],
            alignment: getAlignment(child),
            spacing: { after: 0 },
          }));
        }
      }
      if (paragraphs.length === 0) paragraphs.push(new Paragraph(''));
      return new TableCell({
        children: paragraphs,
        width: { size: Math.floor(CONTENT_WIDTH / 2), type: WidthType.DXA },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
          bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
          left: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
          right: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
        },
        columnSpan: (cellNode.attrs?.colspan as number) || 1,
      });
    });
    return new TableRow({ children: cells });
  });

  const colCount = node.content?.[0]?.content?.length || 1;
  const colWidth = Math.floor(CONTENT_WIDTH / colCount);
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: Array(colCount).fill(colWidth),
    rows,
  });
}

function horizontalRuleToDocx(): Paragraph {
  return new Paragraph({
    children: [new TextRun('')],
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC', space: 1 } },
    spacing: { after: 120 },
  });
}

function nodeToDocx(node: JSONContent): DocxChild[] {
  switch (node.type) {
    case 'paragraph': return [paragraphToDocx(node)];
    case 'heading': return [headingToDocx(node)];
    case 'blockquote': return blockquoteToDocx(node);
    case 'bulletList':
    case 'orderedList': return listToDocx(node);
    case 'table': return [tableToDocx(node)];
    case 'horizontalRule': return [horizontalRuleToDocx()];
    default: return [];
  }
}

/** 将 Tiptap JSON 转换为 docx Buffer */
export async function bufferFromJson(json: JSONContent): Promise<Buffer> {
  const children: DocxChild[] = [];
  for (const node of json.content || []) {
    children.push(...nodeToDocx(node));
  }
  if (children.length === 0) children.push(new Paragraph(''));

  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: 'Arial', size: 24 }, paragraph: { spacing: { line: 360 } } },
      },
      paragraphStyles: [
        {
          id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 36, bold: true, font: 'Arial', color: '1A1A1A' },
          paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 0 },
        },
        {
          id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 30, bold: true, font: 'Arial', color: '1A1A1A' },
          paragraph: { spacing: { before: 200, after: 100 }, outlineLevel: 1 },
        },
        {
          id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 26, bold: true, font: 'Arial', color: '1A1A1A' },
          paragraph: { spacing: { before: 160, after: 80 }, outlineLevel: 2 },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: 'bullets',
          levels: [
            {
              level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } },
            },
            {
              level: 1, format: LevelFormat.BULLET, text: '\u25E6', alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 1440, hanging: 360 } } },
            },
          ],
        },
        {
          reference: 'numbered',
          levels: [
            {
              level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } },
            },
            {
              level: 1, format: LevelFormat.DECIMAL, text: '%2.', alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 1440, hanging: 360 } } },
            },
          ],
        },
      ],
    },
    sections: [{
      properties: {
        page: {
          size: { width: PAGE_WIDTH, height: 16838 },
          margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
        },
      },
      children,
    }],
  });

  return Packer.toBuffer(doc);
}

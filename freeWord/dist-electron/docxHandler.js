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
exports.htmlFromDocx = htmlFromDocx;
exports.bufferFromJson = bufferFromJson;
const mammoth = __importStar(require("mammoth"));
const docx_1 = require("docx");
/** 读取 docx 文件，返回 HTML */
async function htmlFromDocx(filePath) {
    const result = await mammoth.convertToHtml({ path: filePath }, {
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
        convertImage: mammoth.images.imgElement((image) => image.read().then((buffer) => ({
            src: `data:${image.contentType};base64,${buffer.toString('base64')}`,
            alt: image.altText || '',
        }))),
    });
    return { html: result.value, messages: result.messages };
}
const PAGE_WIDTH = 11906;
const MARGIN = 1440;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
function hexColor(color) {
    if (!color)
        return undefined;
    return color.replace(/^#/, '').toUpperCase();
}
function ptToHalfPoint(pt) {
    if (!pt)
        return undefined;
    const num = parseFloat(pt);
    return isNaN(num) ? undefined : Math.round(num * 2);
}
function marksToRunOptions(marks = []) {
    const opts = {};
    for (const mark of marks) {
        switch (mark.type) {
            case 'bold':
                opts.bold = true;
                break;
            case 'italic':
                opts.italics = true;
                break;
            case 'underline':
                opts.underline = {};
                break;
            case 'strike':
                opts.strike = true;
                break;
            case 'code':
                opts.font = 'Courier New';
                break;
            case 'textStyle':
                if (mark.attrs?.fontSize)
                    opts.size = ptToHalfPoint(String(mark.attrs.fontSize));
                if (mark.attrs?.color)
                    opts.color = hexColor(String(mark.attrs.color));
                if (mark.attrs?.fontFamily)
                    opts.font = String(mark.attrs.fontFamily);
                break;
            case 'highlight':
                opts.highlight = 'yellow';
                break;
            default: break;
        }
    }
    return opts;
}
function inlineNodesToDocx(nodes = []) {
    const result = [];
    for (const node of nodes) {
        if (node.type === 'text') {
            const opts = marksToRunOptions(node.marks);
            const run = new docx_1.TextRun({ text: node.text, ...opts });
            const linkMark = node.marks?.find((m) => m.type === 'link');
            if (linkMark?.attrs?.href) {
                result.push(new docx_1.ExternalHyperlink({ children: [run], link: linkMark.attrs.href }));
            }
            else {
                result.push(run);
            }
        }
        else if (node.type === 'hardBreak') {
            result.push(new docx_1.TextRun({ break: 1 }));
        }
        else if (node.type === 'image') {
            const src = node.attrs?.src || '';
            if (src.startsWith('data:image')) {
                try {
                    const mimeMatch = src.match(/^data:image\/(\w+);base64,/);
                    const mime = mimeMatch ? mimeMatch[1] : 'png';
                    const data = Buffer.from(src.split(',')[1], 'base64');
                    const width = node.attrs?.width || 400;
                    const height = node.attrs?.height || 300;
                    const imageOptions = {
                        type: mime === 'jpeg' ? 'jpg' : mime,
                        data,
                        transformation: { width, height },
                        altText: {
                            title: node.attrs?.alt || 'Image',
                            description: node.attrs?.alt || 'Image',
                            name: 'image',
                        },
                    };
                    result.push(new docx_1.ImageRun(imageOptions));
                }
                catch (e) {
                    // 跳过无效图片
                }
            }
        }
    }
    return result;
}
const ALIGN_MAP = {
    left: docx_1.AlignmentType.LEFT,
    center: docx_1.AlignmentType.CENTER,
    right: docx_1.AlignmentType.RIGHT,
    justify: docx_1.AlignmentType.JUSTIFIED,
};
function getAlignment(node) {
    const key = node.attrs?.textAlign;
    return key ? ALIGN_MAP[key] || undefined : undefined;
}
function paragraphToDocx(node) {
    const children = inlineNodesToDocx(node.content);
    if (children.length === 0)
        children.push(new docx_1.TextRun(''));
    return new docx_1.Paragraph({
        children,
        alignment: getAlignment(node),
        spacing: { after: 120, line: 360 },
    });
}
function headingToDocx(node) {
    const level = node.attrs?.level || 1;
    const headingLevels = [docx_1.HeadingLevel.HEADING_1, docx_1.HeadingLevel.HEADING_2, docx_1.HeadingLevel.HEADING_3];
    const children = inlineNodesToDocx(node.content);
    if (children.length === 0)
        children.push(new docx_1.TextRun(''));
    return new docx_1.Paragraph({
        children,
        heading: headingLevels[level - 1] || docx_1.HeadingLevel.HEADING_1,
        alignment: getAlignment(node),
        spacing: { before: 240, after: 120 },
    });
}
function blockquoteToDocx(node) {
    const paragraphs = (node.content || []).map((child) => new docx_1.Paragraph({
        children: inlineNodesToDocx(child.content),
        alignment: getAlignment(child),
        indent: { left: 720 },
        spacing: { after: 120 },
        border: { left: { style: docx_1.BorderStyle.SINGLE, size: 12, color: '999999', space: 8 } },
    }));
    return paragraphs.length ? paragraphs : [new docx_1.Paragraph('')];
}
function listItemToDocx(node, reference, level = 0) {
    const paragraphs = [];
    for (const child of node.content || []) {
        if (child.type === 'paragraph') {
            paragraphs.push(new docx_1.Paragraph({
                children: inlineNodesToDocx(child.content),
                numbering: { reference, level },
                spacing: { after: 60 },
            }));
        }
        else if (child.type === 'bulletList' || child.type === 'orderedList') {
            paragraphs.push(...listToDocx(child, level + 1));
        }
    }
    return paragraphs;
}
function listToDocx(node, level = 0) {
    const reference = node.type === 'orderedList' ? 'numbered' : 'bullets';
    const paragraphs = [];
    for (const item of node.content || []) {
        paragraphs.push(...listItemToDocx(item, reference, level));
    }
    return paragraphs;
}
function tableToDocx(node) {
    const rows = (node.content || []).map((rowNode) => {
        const cells = (rowNode.content || []).map((cellNode) => {
            const paragraphs = [];
            for (const child of cellNode.content || []) {
                if (child.type === 'paragraph') {
                    const runs = inlineNodesToDocx(child.content);
                    paragraphs.push(new docx_1.Paragraph({
                        children: runs.length ? runs : [new docx_1.TextRun('')],
                        alignment: getAlignment(child),
                        spacing: { after: 0 },
                    }));
                }
            }
            if (paragraphs.length === 0)
                paragraphs.push(new docx_1.Paragraph(''));
            return new docx_1.TableCell({
                children: paragraphs,
                width: { size: Math.floor(CONTENT_WIDTH / 2), type: docx_1.WidthType.DXA },
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                borders: {
                    top: { style: docx_1.BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                    bottom: { style: docx_1.BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                    left: { style: docx_1.BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                    right: { style: docx_1.BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                },
                columnSpan: cellNode.attrs?.colspan || 1,
            });
        });
        return new docx_1.TableRow({ children: cells });
    });
    const colCount = node.content?.[0]?.content?.length || 1;
    const colWidth = Math.floor(CONTENT_WIDTH / colCount);
    return new docx_1.Table({
        width: { size: CONTENT_WIDTH, type: docx_1.WidthType.DXA },
        columnWidths: Array(colCount).fill(colWidth),
        rows,
    });
}
function horizontalRuleToDocx() {
    return new docx_1.Paragraph({
        children: [new docx_1.TextRun('')],
        border: { bottom: { style: docx_1.BorderStyle.SINGLE, size: 6, color: 'CCCCCC', space: 1 } },
        spacing: { after: 120 },
    });
}
function nodeToDocx(node) {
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
async function bufferFromJson(json) {
    const children = [];
    for (const node of json.content || []) {
        children.push(...nodeToDocx(node));
    }
    if (children.length === 0)
        children.push(new docx_1.Paragraph(''));
    const doc = new docx_1.Document({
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
                            level: 0, format: docx_1.LevelFormat.BULLET, text: '\u2022', alignment: docx_1.AlignmentType.LEFT,
                            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
                        },
                        {
                            level: 1, format: docx_1.LevelFormat.BULLET, text: '\u25E6', alignment: docx_1.AlignmentType.LEFT,
                            style: { paragraph: { indent: { left: 1440, hanging: 360 } } },
                        },
                    ],
                },
                {
                    reference: 'numbered',
                    levels: [
                        {
                            level: 0, format: docx_1.LevelFormat.DECIMAL, text: '%1.', alignment: docx_1.AlignmentType.LEFT,
                            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
                        },
                        {
                            level: 1, format: docx_1.LevelFormat.DECIMAL, text: '%2.', alignment: docx_1.AlignmentType.LEFT,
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
    return docx_1.Packer.toBuffer(doc);
}

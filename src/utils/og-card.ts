import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { create, type Font } from 'fontkitten';
import sharp from 'sharp';
import type { ShelfId } from '../data/site';

export type Cover = { title: string; shelf: ShelfId; label: string; date?: string };

// Convert local variable-font outlines to paths. No dependency on the CI host's CJK fonts.
const css = createRequire(import.meta.url).resolve('@fontsource-variable/noto-sans-sc/index.css');
const ranges = new Map<number, string>();
for (const match of fs.readFileSync(css, 'utf8').matchAll(/url\(([^)]+)\)[^}]*?unicode-range:\s*([^;]+)/g)) {
  for (const [, first, last] of match[2].matchAll(/U\+([0-9a-f]+)(?:-([0-9a-f]+))?/gi)) {
    for (let cp = parseInt(first, 16); cp <= parseInt(last || first, 16); cp++) ranges.set(cp, match[1]);
  }
}
const fonts = new Map<string, Font>();
function glyph(char: string) {
  const cp = char.codePointAt(0)!;
  const source = ranges.get(cp);
  if (!source) return null;
  let font = fonts.get(source);
  if (!font) {
    const loaded = create(fs.readFileSync(path.resolve(path.dirname(css), source)));
    if (loaded.isCollection) throw new Error('分享图字体格式不符');
    font = loaded;
    fonts.set(source, font);
  }
  if (!font.hasGlyphForCodePoint(cp)) return null;
  const shape = font.glyphForCodePoint(cp);
  return { d: shape.path.toSVG(), em: font.unitsPerEm, width: shape.advanceWidth / font.unitsPerEm };
}

const shapes = new Map<string, NonNullable<ReturnType<typeof glyph>>>();
function letters(text: string) {
  return Array.from(text.normalize('NFC'), char => {
    if (!shapes.has(char)) shapes.set(char, glyph(char) ?? glyph('？')!);
    return shapes.get(char)!;
  });
}
const advance = (text: string) => letters(text).reduce((n, g) => n + g.width + 0.022, 0);
function line(text: string, x: number, y: number, size: number, color = '#152134', weight = 43) {
  const paths = letters(text).map(g => {
    const scale = size / g.em;
    const item = '<path d="' + g.d + '" transform="translate(' + x + ' ' + y + ') scale(' + scale + ' ' + -scale + ')"/>';
    x += size * (g.width + 0.022);
    return g.d ? item : '';
  });
  return '<g fill="' + color + '" stroke="' + color + '" stroke-width="' + weight + '" stroke-linejoin="round">' + paths.join('') + '</g>';
}

function titleLines(title: string) {
  const tokens = title.trim().match(/[a-zA-Z0-9._+#-]+|./gu) || [];
  for (const size of [78, 70, 62, 54, 48, 42, 36]) {
    const rows = [''];
    for (const token of tokens) {
      for (const part of advance(token) * size > 714 ? Array.from(token) : [token]) {
        const last = rows.length - 1;
        const next = rows[last] + part;
        if (advance(next) * size > 714 && (!/^[，。？！：、）”]$/.test(part) || advance(next) * size > 745)) {
          rows.push(part.trimStart());
        } else rows[last] = next;
      }
    }
    if (rows.length <= 2 || (rows.length === 3 && size <= 54)) return { size, rows };
    if (size === 36) return { size, rows: [...rows.slice(0, 2), Array.from(rows[2]).slice(0, -2).join('') + '…'] };
  }
  throw new Error('分享图标题排版失败');
}

export async function renderCover(cover: Cover) {
  const art = fs.readFileSync(path.resolve('public/assets/icons', cover.shelf + '.svg'), 'utf8')
    .replace('width="128" height="128"', 'x="812" y="145" width="330" height="330"');
  const mark = fs.readFileSync('public/assets/mark.svg', 'utf8').match(/<path\b[^>]+\/>/g)!.join('');
  const { size, rows } = titleLines(cover.title);
  const blue = '#235DA3';
  const title = rows.map((row, i) => line(row, 72, 342 + size * (0.34 + (i - (rows.length - 1) / 2) * 1.32), size, '#152134', 54)).join('');
  const body = [
    '<rect width="1200" height="630" fill="#fff"/>',
    '<path d="M72 126H1128M72 504H1128" stroke="#152134" stroke-width="2"/>',
    '<g fill="#235DA3" transform="translate(70 46) scale(.8)">' + mark + '</g>',
    line('Aurora', 136, 86, 36, '#152134', 61),
    line(cover.date ? '生存与认知' : '个人技术博客', cover.date ? 989 : 966, 84, 26),
    '<path d="M74 187H112" stroke="#235DA3" stroke-width="5"/>',
    line(cover.label, 130, 196, 27, blue),
    title, art,
    line(cover.date || 'Java 后端  /  AI 应用  /  工程实践', 74, 570, 27),
    line('aauroral.cn', 972, 570, 27, blue),
  ].join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">' + body + '</svg>';
  return sharp(Buffer.from(svg)).png({ palette: true, colours: 128 }).toBuffer();
}

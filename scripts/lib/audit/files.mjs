import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

export const slash = file => file.replaceAll('\\', '/');
export const read = (root, file) => fs.readFileSync(path.resolve(root, file), 'utf8');

export function filesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => slash(path.relative(dir, path.join(entry.parentPath, entry.name))))
    .sort();
}

export function inventoryOf(dir) {
  const list = filesUnder(dir);
  const exact = new Set(list);
  const lower = new Map();
  for (const file of list) {
    const key = file.toLowerCase();
    if (!lower.has(key)) lower.set(key, file);
  }
  return { list, exact, lower };
}

export function location(file, text, offset = 0) {
  const safe = Math.max(0, Math.min(text.length, offset ?? 0));
  const lines = text.slice(0, safe).split('\n');
  const col = lines.at(-1).replace(/\r$/, '').length + 1;
  return slash(file) + ':' + lines.length + ':' + col;
}

export function byteToCharOffset(buf, byteOffset = 0) {
  const safe = Math.max(0, Math.min(buf.length, byteOffset ?? 0));
  return buf.subarray(0, safe).toString('utf8').length;
}

export function createIssue(where, target, reason) {
  const label = target === undefined || target === null || target === '' ? '(空)' : String(target);
  const head = String(where);
  const match = /^(.+?):(\d+):(\d+)(?:\s+(.+))?$/.exec(head);
  return {
    location: head,
    file: match ? match[1] : head,
    line: match ? Number(match[2]) : 1,
    column: match ? Number(match[3]) : 1,
    field: match?.[4] || '',
    target: label,
    reason,
    message: `${head} [${label}] ${reason}`,
  };
}

// Map a data path to its actual literal, including repeated values in different arrays.
export function dataLocations(file, text, json = false) {
  const cleanFile = slash(file);
  const tree = json ? ts.parseJsonText(cleanFile, text)
    : ts.createSourceFile(cleanFile, text, ts.ScriptTarget.Latest, true);
  const positions = new Map();
  function propName(name) {
    if (!name) return null;
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
    return null;
  }
  function index(node, key) {
    if (!node) return;
    positions.set(key, node.getStart(tree));
    if (ts.isObjectLiteralExpression(node)) {
      for (const prop of node.properties) {
        if (ts.isPropertyAssignment(prop)) {
          const name = propName(prop.name);
          if (name !== null) index(prop.initializer, key ? key + '.' + name : name);
        } else if (ts.isShorthandPropertyAssignment(prop)) {
          const name = prop.name.text;
          positions.set(key ? key + '.' + name : name, prop.name.getStart(tree));
        }
      }
    } else if (ts.isArrayLiteralExpression(node)) {
      node.elements.forEach((item, i) => index(item, key + '[' + i + ']'));
    } else if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
      index(node.expression, key);
    }
  }
  for (const statement of tree.statements) {
    if (json) index(statement.expression, '');
    else if (ts.isVariableStatement(statement)) {
      for (const d of statement.declarationList.declarations) index(d.initializer, d.name.getText(tree));
    }
  }
  return key => {
    let parent = key;
    while (parent && !positions.has(parent)) parent = parent.replace(/(?:\.?[^.[\]]+|\[\d+\])$/, '');
    const offset = positions.has(parent) ? positions.get(parent) : 0;
    return location(cleanFile, text, offset) + (key ? ' ' + key : '');
  };
}

export function normalizeBase(base = '/') {
  const trimmed = String(base || '/').trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? '/' + trimmed : '/';
}

function decodePart(part, raw) {
  try {
    return decodeURIComponent(part);
  } catch {
    throw new Error('无效的 URL 百分号编码：' + raw);
  }
}

// Resolve like a browser. Keep a case-sensitive inventory even on Windows.
export function localTarget(raw, page, base = '/') {
  const href = String(raw ?? '').trim();
  if (!href) throw new Error('地址不能为空');
  if (/^[a-z]:[\\/]/i.test(href) || /^(?:file|javascript|vbscript):/i.test(href)) {
    throw new Error('禁止使用本地文件路径或脚本协议：' + href);
  }
  if (/^(?:https?:|mailto:|tel:|data:|blob:|\/\/)/i.test(href)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    throw new Error('不支持的链接协议：' + href);
  }

  const normBase = normalizeBase(base);
  const prefix = normBase === '/' ? '' : normBase;
  const cleanPage = page.startsWith('/') ? page : '/' + page;
  let url;
  try {
    url = new URL(href, 'https://local.invalid' + prefix + cleanPage);
  } catch {
    throw new Error('无法解析的 URL：' + href);
  }
  const pathname = decodePart(url.pathname, href);
  if (url.origin !== 'https://local.invalid' || (prefix && pathname !== prefix && !pathname.startsWith(prefix + '/'))) {
    throw new Error('链接超出部署路径 ' + normBase);
  }
  return {
    path: pathname.slice(prefix.length) || '/',
    search: url.search,
    hash: url.hash ? decodePart(url.hash.slice(1), href) : '',
  };
}

export function htmlReferences(node) {
  const refs = [];
  for (const { name, prefix, value } of node.attrs || []) {
    const full = prefix ? prefix + ':' + name : name;
    const attr = node.sourceCodeLocation?.attrs?.[full] || node.sourceCodeLocation?.attrs?.[name];
    if (!attr) continue;
    const image = ['img', 'source', 'image'].includes(node.tagName) || name === 'poster';
    if (['href', 'src', 'poster', 'xlink:href'].includes(full) || ['href', 'src', 'poster'].includes(name)) {
      refs.push({ url: value, image, attr, tag: node.tagName, attrName: full });
    } else if (name === 'srcset' && image) {
      // URLs can contain commas, notably data URLs. Descriptors end at the next comma.
      for (const match of value.matchAll(/(?:^|,)\s*([^\s,]\S*?)(?=\s|,\s|$)/g)) {
        refs.push({ url: match[1], image, attr, tag: node.tagName, attrName: full });
      }
    }
  }
  return refs;
}

export function walkHtml(node, visit, inTemplate = false) {
  if (node.tagName) visit(node, inTemplate);
  for (const child of node.childNodes || []) walkHtml(child, visit, inTemplate);
  if (node.content) walkHtml(node.content, visit, true);
}

// Normalize smartypants quote/dash/ellipsis conversions when matching headings against Markdown AST.
export function normalizeTypography(text) {
  return String(text ?? '')
    .replace(/''/g, '"')
    .replace(/``/g, '"')
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2014/g, '---')
    .replace(/\u2013/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}

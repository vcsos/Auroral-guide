import fs from 'node:fs';
import path from 'node:path';
import { createIssue, walkHtml } from './files.mjs';

// The generator uses literal prefixes. Bot-specific deny-all groups do not apply to regular search.
export function sitemapConflicts(robots, sitemap) {
  let general = false;
  const blocked = [];
  for (const line of robots.split(/\r?\n/)) {
    const match = line.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    const field = match[1].toLowerCase();
    if (field === 'user-agent') general = match[2] === '*';
    if (general && field === 'disallow' && match[2]) blocked.push(match[2]);
  }
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(m => new URL(m[1]).pathname)
    .filter(url => blocked.some(prefix => url.startsWith(prefix)) || /\/study\/?$/.test(url));
}

export function auditDiscovery(out, label, base, pages, inventory, notes, issues) {
  const prefix = base === '/' ? '' : base;
  const read = file => fs.readFileSync(path.join(out, file), 'utf8');
  const report = (file, target, reason) => issues.push(createIssue(label + '/' + file + ':1:1', target, reason));
  if (inventory.has('robots.txt') && inventory.has('sitemap.xml')) {
    for (const url of sitemapConflicts(read('robots.txt'), read('sitemap.xml'))) {
      report('sitemap.xml', url, '站点地图包含禁止抓取或索引的页面');
    }
  }
  const allowed = new Set(['og/default.png', ...notes.map(n => 'og/notes/' + n.id + '.png')]);
  for (const file of inventory) {
    if (file.startsWith('og/') && !allowed.has(file)) report(file, file, '存在草稿或过期分享图');
  }
  const checked = new Set();
  for (const { relInDist: file, doc } of pages) {
    const meta = new Map();
    const styles = new Set();
    let serif, jsonLd;
    walkHtml(doc, (node, inTemplate) => {
      if (!node.tagName || inTemplate) return;
      const attr = name => node.attrs.find(a => a.name === name)?.value;
      if (node.tagName === 'meta') meta.set(attr('property') || attr('name'), attr('content'));
      if (node.tagName === 'link' && attr('rel') === 'stylesheet') styles.add(attr('href'));
      if (node.tagName === 'article' && attr('data-serif-css')) serif = attr('data-serif-css');
      if (node.tagName === 'script' && attr('type') === 'application/ld+json') jsonLd = node.childNodes[0]?.value;
    });
    if (file === 'study/index.html' && meta.get('robots') !== 'noindex, nofollow') {
      report(file, 'robots', '学习中心缺少 noindex, nofollow');
    }
    const id = file.match(/^notes\/([^/]+)\/index\.html$/)?.[1];
    const image = id ? 'og/notes/' + id + '.png' : 'og/default.png';
    const url = 'https://aauroral.cn' + prefix + '/' + image;
    if (meta.get('og:image') !== url || meta.get('twitter:image') !== url ||
        meta.get('twitter:card') !== 'summary_large_image' || meta.get('og:image:width') !== '1200' ||
        meta.get('og:image:height') !== '630' || !inventory.has(image)) {
      report(file, url, '分享图缺失、尺寸或地址不一致');
    } else if (!checked.has(image)) {
      const buf = fs.readFileSync(path.join(out, image));
      if (buf.length < 24 || buf.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
          buf.readUInt32BE(16) !== 1200 || buf.readUInt32BE(20) !== 630) report(file, image, '分享图应为 1200×630 PNG');
      checked.add(image);
    }
    if (!id) continue;
    let article;
    try { article = [JSON.parse(jsonLd)].flat().find(item => item['@type'] === 'Article'); } catch { /* reported below */ }
    if (article?.image !== url) report(file, 'Article.image', '结构化数据与分享图不一致');
    const sheet = serif?.slice(prefix.length + 1);
    if (!serif?.startsWith(prefix + '/_astro/') || styles.has(serif) || !inventory.has(sheet) ||
        !read(sheet).includes('Noto Serif SC')) report(file, 'data-serif-css', '宋体样式表须独立输出并按需加载');
  }
}

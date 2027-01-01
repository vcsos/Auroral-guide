import { visit } from 'unist-util-visit';
import { safeLink, safeImage } from '../utils/content-policy.ts';

// Only attribute-free formatting tags. Fenced and inline code are text in mdast.
const formatting = /^<\/?(?:strong|em|b|i|u|s|del|ins|sub|sup|mark|kbd|code|small|abbr|ruby|rt|rp)>$|^<br\s*\/?>$/i;

export function contentIssues(tree) {
  const problems = [];
  const definitions = new Map();
  visit(tree, 'definition', def => {
    if (!definitions.has(def.identifier)) definitions.set(def.identifier, def.url);
  });
  visit(tree, node => {
    const report = message => problems.push({ offset: node.position?.start.offset ?? 0, value: node.type, message });
    if (node.type === 'html' && !formatting.test(node.value)) report('仅允许无属性的行内排版标签，HTML 示例请放入代码块');
    if ((node.type === 'link' || node.type === 'definition') && !safeLink(node.url)) report('不允许的链接地址');
    const image = node.type === 'imageReference' ? definitions.get(node.identifier)
      : node.type === 'image' ? node.url : undefined;
    if (image !== undefined && !safeImage(image)) report('配图必须使用站内 /assets/ 路径');
  });
  return problems;
}

export function checkContent(tree) {
  const [issue] = contentIssues(tree);
  if (issue) throw new Error(issue.message + '（正文偏移 ' + issue.offset + '）');
}

export function remarkContentPolicy() {
  return tree => checkContent(tree);
}

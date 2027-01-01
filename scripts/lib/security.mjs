import { createHash } from 'node:crypto';
import fs from 'node:fs';

export function sensitivePath(path) {
  const name = path.replaceAll('\\', '/').split('/').pop();
  if (['.env.deploy.example', '.env.example'].includes(name)) return false;
  return /^(?:ANTIGRAVITY_HANDOFF\.md|\.env(?:\..*)?)$|\.(?:pem|key|crt|pfx|p12)$/i.test(name);
}

export function hasSecrets(text) {
  return /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:github_pat_|gh[pousr]_)[a-zA-Z0-9_]{30,}|^DEPLOY_(?:KEY|HOST)=(?!your-server-ip-or-host\s*$)\S+/m.test(text);
}

export function scriptHash(code) {
  return 'sha256-' + createHash('sha256').update(code.replace(/\r\n?/g, '\n')).digest('base64');
}

// Authorize only the reviewed, synchronous theme and reader bootstraps.
export function trustedScripts() {
  const hashes = new Set();
  for (const name of ['BaseLayout', 'PostLayout']) {
    const file = new URL('../../src/layouts/' + name + '.astro', import.meta.url);
    const code = fs.readFileSync(file, 'utf8').match(/<script is:inline>([\s\S]*?)<\/script>/)?.[1];
    if (!code) throw new Error(name + ' 缺失初始化脚本');
    hashes.add(scriptHash(code));
  }
  return hashes;
}

export function unsafeMarkup(node, hashes) {
  if (!node.tagName) return false;
  if (node.attrs.some(a => /^on/i.test(a.name) || ['srcdoc', 'style'].includes(a.name))) return true;
  if (['style', 'base', 'object', 'embed', 'iframe'].includes(node.tagName)) return true;
  if (node.tagName !== 'script') return false;
  const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
  if ('src' in attrs) return !/^\/(?!\/)[^\\?#]*\/_astro\/[^/]+\.js$|^\/_astro\/[^/]+\.js$/.test(attrs.src);
  if (['application/json', 'application/ld+json'].includes(attrs.type)) return false;
  if (attrs.type === 'speculationrules') {
    try {
      const parsed = JSON.parse(node.childNodes.map(n => n.value).join(''));
      return !parsed || typeof parsed !== 'object' || Array.isArray(parsed);
    } catch {
      return true;
    }
  }
  return !hashes.has(scriptHash(node.childNodes.map(n => n.value).join('')));
}

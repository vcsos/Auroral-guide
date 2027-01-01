import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseMarkdown } from '../src/utils/chapters.ts';
import { safeLink, safeImage } from '../src/utils/content-policy.ts';
import { checkContent } from '../src/plugins/content-policy.mjs';
import { importNote } from '../scripts/lib/import-note.mjs';
import { readImageIndex, COLLECTION_REGISTRY } from '../scripts/lib/collection.mjs';
import { privateImages } from '../scripts/lib/publication.mjs';
import { sensitivePath, hasSecrets, trustedScripts, unsafeMarkup } from '../scripts/lib/security.mjs';

const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-qa-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('Markdown allows formatting, code samples and bounded local media', () => {
  checkContent(parseMarkdown('<strong>正文</strong>\n\n~~~html\n<div class="example">\n~~~\n\n![图](/assets/articles/a.webp)'));
  assert.throws(() => checkContent(parseMarkdown('<strong class="sample">正文</strong>')), /排版标签/);
  assert.throws(() => checkContent(parseMarkdown('![示意图][ref]\n\n[ref]: https://example.org/img.webp')), /配图/);
  assert.equal(safeLink('https://example.org/guide'), true);
  assert.equal(safeLink('mailto:author@example.org'), true);
  assert.equal(safeLink('//example.org'), false);
  assert.equal(safeLink('file:example'), false);
  assert.equal(safeImage('/assets/../notes'), false);
});

test('importer refuses disallowed markup before saving any article', async t => {
  const root = fixture(t);
  const input = path.join(root, 'entry.md');
  fs.writeFileSync(input, '# 导入\n\n<strong class="sample">正文</strong>');
  await assert.rejects(importNote(input, { type: 'devlog' }, root), /排版标签/);
  assert.ok(!fs.existsSync(path.join(root, 'src/content/devlogs/entry.md')));
});

test('all collections share a single public and draft media inventory', t => {
  const root = fixture(t);
  for (const { dir } of Object.values(COLLECTION_REGISTRY)) {
    const target = path.join(root, dir);
    fs.mkdirSync(target, { recursive: true });
    const original = fs.readdirSync(dir, { recursive: true }).find(file => file.endsWith('.md'));
    const sample = read(path.join(dir, original));
    const body = sample.replace(/^draft:.*$/m, '').replace(/^---\n/, '---\ndraft: true\n');
    fs.writeFileSync(path.join(target, 'private.md'), body + '\n\n![私有](/assets/articles/' + path.basename(dir) + '.webp)\n');
  }
  const index = readImageIndex(root);
  assert.equal(index.drafts.length, 9);
  const blocked = privateImages(index);
  for (const { dir } of Object.values(COLLECTION_REGISTRY)) {
    assert.ok(blocked.has('/assets/articles/' + path.basename(dir) + '.webp'));
  }
  index.notes.push({ body: '![复用](/assets/articles/devlogs.webp)' });
  assert.ok(!privateImages(index).has('/assets/articles/devlogs.webp'));
});

test('server policies authorize only the two pre-paint scripts and cover errors', () => {
  const allowed = trustedScripts();
  assert.equal(allowed.size, 2);
  for (const file of ['nginx-aauroral.conf', 'Caddyfile']) {
    const config = read('docs/deploy/' + file);
    const policy = config.match(/Content-Security-Policy "([^"]+)"/)[1];
    assert.deepEqual(new Set(policy.match(/sha256-[a-zA-Z0-9+/=]+/g)), allowed);
    assert.doesNotMatch(policy, /unsafe-(inline|eval)/);
    assert.match(policy, /style-src 'self';/);
    if (file === 'Caddyfile') assert.match(config, /handle_errors \{\s+import aurora_headers/);
    else assert.doesNotMatch(config.slice(config.indexOf('error_page 404')), /^\s*add_header /m);
  }
  const inline = { tagName: 'script', attrs: [], childNodes: [{ value: 'unexpected' }] };
  assert.equal(unsafeMarkup(inline, allowed), true);
  assert.equal(unsafeMarkup({ tagName: 'p', attrs: [{ name: 'style' }] }, allowed), true);
});

test('handoff, credentials and certificates are prohibited even if forced into Git', () => {
  assert.match(read('.gitignore'), /^\/ANTIGRAVITY_HANDOFF\.md$/m);
  for (const file of ['ANTIGRAVITY_HANDOFF.md', '.env.deploy', 'private/secret.pem', 'cert.crt', 'test.key']) {
    assert.equal(sensitivePath(file), true);
  }
  assert.equal(sensitivePath('.env.deploy.example'), false);
  assert.equal(hasSecrets(read('.env.deploy.example')), false);
  assert.equal(hasSecrets('DEPLOY_HOST=' + 'private.invalid'), true);
});

test('publisher requires verified hosts, audited packages and atomic rollback', () => {
  const local = read('scripts/deploy-server.ps1');
  assert.match(local, /StrictHostKeyChecking=yes/);
  assert.match(local, /\$deployUser -cne 'aurora-deploy'/);
  assert.match(local, /\$deployDir -cne '\/var\/www\/aauroral.cn'/);
  assert.match(local, /\n}\nif .*'test'[\s\S]+?'audit', '--', '--dist'[\s\S]+?if \(\$DryRun\)/);
  const init = read('docs/deploy/init-nginx-acme.sh');
  assert.doesNotMatch(init, /curl.*\|\s*sh/);
  assert.match(init, /sha256sum -c -[\s\S]+?tar -xzf/);
  assert.match(init, /nginx -t && systemctl enable/);
  const remote = read('docs/deploy/publish-release.sh');
  assert.match(remote, /flock -w/);
  assert.match(remote, /point_to "\$old" current/);
  const goaccessRaw = fs.readFileSync('docs/deploy/setup-goaccess.sh', 'utf8');
  assert.equal(goaccessRaw.includes('\r\n'), false, 'setup-goaccess.sh must use LF line endings');
  assert.doesNotMatch(goaccessRaw, /curl.*\|\s*sh/);
  assert.match(goaccessRaw, /\/var\/www\|\/var\/www\/\*/, 'GoAccess setup must refuse /var/www report directory');
  assert.match(goaccessRaw, /anonymize-ip true/);
  assert.match(goaccessRaw, /log-format COMBINED/);
  assert.match(goaccessRaw, /flock -w/);
  assert.match(goaccessRaw, /mv -fT/);
  assert.match(goaccessRaw, /htpasswd -B/);
  assert.match(goaccessRaw, /location \^~ \/_analytics\/db\/ \{/);
  assert.match(goaccessRaw, /\[nginx-http-auth\]/);
  const nginxConf = read('docs/deploy/nginx-aauroral.conf');
  assert.match(nginxConf, /access_log \/var\/log\/nginx\/aauroral\.cn\.access\.log combined;/);
  assert.match(nginxConf, /zone=aurora_analytics:5m rate=2r\/s;/);
  assert.match(nginxConf, /include \/etc\/nginx\/snippets\/aurora-analytics\*\.conf;/);
  assert.match(read('src/scripts/theme.ts'), /parsed\.paper\s*=\s*null/, 'toggleTheme must clear paper lock so navbar and page switch together');
  assert.match(read('src/pages/robots.txt.ts'), /\/_analytics\//, 'robots.txt must disallow /_analytics/');
});

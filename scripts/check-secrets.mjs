import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { hasSecrets, sensitivePath } from './lib/security.mjs';

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
for (const file of tracked) {
  if (sensitivePath(file) || (fs.existsSync(file) && hasSecrets(fs.readFileSync(file, 'utf8')))) {
    console.error('请移出敏感文件或凭据：' + file);
    process.exitCode = 1;
  }
}

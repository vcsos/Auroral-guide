import fs from 'node:fs';
import path from 'node:path';
import { auditSource } from './source.mjs';
import { auditDist } from './dist.mjs';
import { auditSearchFile } from './search-check.mjs';
import { slash } from './files.mjs';

export { auditSource } from './source.mjs';
export { auditDist } from './dist.mjs';
export { auditSearchFile } from './search-check.mjs';

export async function runAudit({
  root = process.cwd(),
  outDir = path.resolve(root, 'dist'),
  base,
  checkSource = true,
  checkIndex = true,
  checkDist = 'auto',
} = {}) {
  const issues = [];
  const sourceResult = await auditSource(root);
  if (checkSource) issues.push(...sourceResult.issues);

  const absOut = path.resolve(outDir);
  const shouldCheckDist = checkDist === true || (checkDist === 'auto' && fs.existsSync(absOut));
  let distResult = null;

  if (shouldCheckDist) {
    distResult = auditDist({
      root,
      outDir: absOut,
      base,
      sourceResult,
    });
    issues.push(...distResult.issues);
  }

  if (checkIndex) {
    issues.push(
      ...auditSearchFile({
        root,
        file: 'public/search-index.json',
        sourceResult,
        distResult,
      }),
    );
    if (shouldCheckDist && fs.existsSync(absOut)) {
      const relDistIndex = slash(path.relative(path.resolve(root), path.join(absOut, 'search-index.json')));
      issues.push(
        ...auditSearchFile({
          root,
          file: relDistIndex,
          sourceResult,
          distResult,
        }),
      );
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    sourceResult,
    distResult,
    checkedDist: shouldCheckDist,
    checkedIndex: checkIndex,
  };
}

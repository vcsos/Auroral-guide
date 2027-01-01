import fs from 'node:fs';
import path from 'node:path';
import { searchPayload } from '../search.mjs';
import { createIssue, dataLocations, localTarget, location, slash } from './files.mjs';

function jsonSyntaxOffset(err) {
  const m = /position\s+(\d+)/i.exec(err?.message || '');
  return m ? Number(m[1]) : 0;
}

function compareArrays(actual, expected, keyPrefix, loc, label, issues) {
  if (!Array.isArray(actual)) {
    issues.push(createIssue(loc(keyPrefix), typeof actual, `${label} 必须是数组`));
    return false;
  }
  const max = Math.max(actual.length, expected.length);
  let same = actual.length === expected.length;
  for (let i = 0; i < max; i++) {
    if (i >= actual.length) {
      issues.push(createIssue(loc(keyPrefix), expected[i], `${label} 缺少条目（索引已过期，请运行 npm run search:index）`));
    } else if (i >= expected.length) {
      issues.push(createIssue(loc(`${keyPrefix}[${i}]`), actual[i], `${label} 存在多余或已下线条目（索引已过期）`));
    } else if (actual[i] !== expected[i]) {
      same = false;
      issues.push(
        createIssue(
          loc(`${keyPrefix}[${i}]`),
          actual[i],
          `${label} 第 ${i + 1} 项不一致（当前为 ${JSON.stringify(actual[i])}，最新应为 ${JSON.stringify(expected[i])}）`,
        ),
      );
    }
  }
  return same;
}

export function auditSearchFile({
  root = process.cwd(),
  file = 'public/search-index.json',
  sourceResult,
  distResult = null,
}) {
  const issues = [];
  const absFile = path.resolve(root, file);
  const relFile = slash(path.relative(path.resolve(root), absFile)) || slash(file);

  if (!fs.existsSync(absFile)) {
    issues.push(createIssue(`${relFile}:1:1`, relFile, '搜索索引文件不存在（请运行 npm run search:index）'));
    return issues;
  }

  const raw = fs.readFileSync(absFile, 'utf8');
  let actual;
  try {
    actual = JSON.parse(raw);
  } catch (error) {
    const off = jsonSyntaxOffset(error);
    issues.push(createIssue(location(relFile, raw, off), relFile, `搜索索引 JSON 解析失败：${error.message}`));
    return issues;
  }

  if (!actual || typeof actual !== 'object' || Array.isArray(actual)) {
    issues.push(createIssue(`${relFile}:1:1`, relFile, '搜索索引根节点必须是对象'));
    return issues;
  }

  const loc = dataLocations(relFile, raw, true);
  const { noteIndex, site, allById, validators } = sourceResult;
  const expected = searchPayload(noteIndex, site, root);
  const draftIds = new Set(noteIndex.drafts.map(d => d.id));
  const publishedMap = new Map(expected.notes.map(n => [n.id, n]));

  // 1. Check featuredIds (order, draft leakage, existence in published notes)
  if (!Array.isArray(actual.featuredIds)) {
    issues.push(createIssue(loc('featuredIds'), typeof actual.featuredIds, 'featuredIds 必须是数组'));
  } else {
    actual.featuredIds.forEach((id, i) => {
      if (draftIds.has(id)) {
        issues.push(createIssue(loc(`featuredIds[${i}]`), id, '草稿文章不能出现在搜索推荐 featuredIds 中'));
      }
    });
    compareArrays(actual.featuredIds, expected.featuredIds, 'featuredIds', loc, '精选文章顺序 featuredIds', issues);
  }

  // 2. Check notes (published set, order, metadata, chapters, sections, and jump targets)
  if (!Array.isArray(actual.notes)) {
    issues.push(createIssue(loc('notes'), typeof actual.notes, 'notes 必须是数组'));
  } else {
    const actualIds = actual.notes.map(n => n?.id);
    const expectedIds = expected.notes.map(n => n.id);

    actual.notes.forEach((item, i) => {
      const id = item?.id;
      if (!id || typeof id !== 'string') {
        issues.push(createIssue(loc(`notes[${i}]`), id, '搜索笔记条目缺少有效的 id'));
        return;
      }
      if (draftIds.has(id)) {
        issues.push(createIssue(loc(`notes[${i}].id`), id, `草稿文章 ${allById.get(id)?.file || id} 混入了公开搜索索引`));
        return;
      }
      const exp = publishedMap.get(id);
      if (!exp) {
        issues.push(createIssue(loc(`notes[${i}].id`), id, '搜索索引包含已删除或不存在的文章 ID（索引已过期）'));
        return;
      }

      const scalarFields = ['dir', 'category', 'title', 'shortTitle', 'rawTitle', 'featuredTitle', 'intro', 'date', 'author', 'series', 'seriesTitle', 'difficulty'];
      for (const field of scalarFields) {
        if (item[field] !== exp[field]) {
          issues.push(
            createIssue(
              loc(`notes[${i}].${field}`),
              item[field],
              `文章 ${id} 的 ${field} 与源文件不一致（最新应为 ${JSON.stringify(exp[field])}）`,
            ),
          );
        }
      }
      compareArrays(item.tags || [], exp.tags || [], `notes[${i}].tags`, loc, `文章 ${id} 的标签`, issues);

      const chValid = Array.isArray(item.chapterTitles);
      const secValid = Array.isArray(item.sections);
      if (!chValid || !secValid) {
        issues.push(createIssue(loc(`notes[${i}]`), id, `文章 ${id} 缺少 chapterTitles 或 sections 数组`));
      } else {
        if (item.chapterTitles.length !== item.sections.length || item.chapterTitles.length === 0) {
          issues.push(
            createIssue(
              loc(`notes[${i}].chapterTitles`),
              `${item.chapterTitles.length}/${item.sections.length}`,
              `文章 ${id} 的 chapterTitles 与 sections 数量不一致，会导致搜索章节跳转错位`,
            ),
          );
        }
        compareArrays(item.chapterTitles, exp.chapterTitles, `notes[${i}].chapterTitles`, loc, `文章 ${id} 的章节标题`, issues);
        compareArrays(item.sections, exp.sections, `notes[${i}].sections`, loc, `文章 ${id} 的章节检索正文`, issues);

        compareArrays(item.chapterIds, exp.chapterIds, `notes[${i}].chapterIds`, loc, `文章 ${id} 的稳定锚点`, issues);
        if (item.legacyParts || exp.legacyParts) {
          compareArrays(item.legacyParts, exp.legacyParts || [], `notes[${i}].legacyParts`, loc, '原章节顺序', issues);
        }
        // Verify the same targets the search dialog will navigate to.
        const srcNote = noteIndex.byId.get(id);
        const distPage = distResult?.pagesByRoute?.get(`/notes/${id}`);
        for (let part = 0; part < item.sections.length; part++) {
          const anchor = item.chapterIds?.[part] || 'part' + part;
          if (distResult && distResult.pagesByRoute.size > 0) {
            if (!distPage) {
              issues.push(createIssue(loc(`notes[${i}].id`), `/notes/${id}`, '搜索结果指向的文章构建页面不存在'));
              break;
            }
            if (!distPage.anchors.has(anchor)) {
              issues.push(
                createIssue(
                  loc(`notes[${i}].sections[${part}]`),
                  `/notes/${id}#${anchor}`,
                  `搜索章节跳转锚点 #${anchor} 在 ${distPage.relFile} 中不存在`,
                ),
              );
            }
          } else if (srcNote && !srcNote.anchors.has(anchor)) {
            issues.push(
              createIssue(
                loc(`notes[${i}].sections[${part}]`),
                `/notes/${id}#${anchor}`,
                `搜索章节跳转锚点 #${anchor} 在 ${srcNote.file} 中不存在`,
              ),
            );
          }
        }
      }
    });

    for (const expId of expectedIds) {
      if (!actualIds.includes(expId)) {
        issues.push(createIssue(loc('notes'), expId, `已发布文章 ${expId} 未收录到搜索索引（请运行 npm run search:index）`));
      }
    }

    if (
      actualIds.length === expectedIds.length &&
      actualIds.every(id => publishedMap.has(id)) &&
      actualIds.some((id, idx) => id !== expectedIds[idx])
    ) {
      const idx = actualIds.findIndex((id, k) => id !== expectedIds[k]);
      issues.push(
        createIssue(
          loc(`notes[${idx}].id`),
          actualIds[idx],
          `搜索索引文章排序已过期（位置 ${idx} 应为 ${expectedIds[idx]}）`,
        ),
      );
    }
  }

  // 3. Check projects & jump targets (/projects/<id>)
  if (!Array.isArray(actual.projects)) {
    issues.push(createIssue(loc('projects'), typeof actual.projects, 'projects 必须是数组'));
  } else {
    if (actual.projects.length !== expected.projects.length) {
      issues.push(createIssue(loc('projects'), actual.projects.length, `搜索索引项目数量（${actual.projects.length}）与最新数据（${expected.projects.length}）不一致`));
    }
    actual.projects.forEach((p, i) => {
      const exp = expected.projects[i];
      if (!exp) return;
      for (const k of ['id', 'title', 'type', 'intro', 'stack', 'detail']) {
        if (p?.[k] !== exp[k]) {
          issues.push(createIssue(loc(`projects[${i}].${k}`), p?.[k], `项目索引字段 projects[${i}].${k} 已过期`));
        }
      }
      if (p?.id && distResult?.pagesByRoute?.size && !distResult.pagesByRoute.has(`/projects/${p.id}`)) {
        issues.push(createIssue(loc(`projects[${i}].id`), `/projects/${p.id}`, '项目搜索跳转页面在构建目录中不存在'));
      }
    });
  }

  // 4. Check repos (including draft note hiding in index [3] and /opensource jump)
  if (!Array.isArray(actual.repos)) {
    issues.push(createIssue(loc('repos'), typeof actual.repos, 'repos 必须是数组'));
  } else {
    if (actual.repos.length !== expected.repos.length) {
      issues.push(createIssue(loc('repos'), actual.repos.length, `搜索索引仓库数量（${actual.repos.length}）与最新数据（${expected.repos.length}）不一致`));
    }
    actual.repos.forEach((row, i) => {
      const exp = expected.repos[i];
      if (!Array.isArray(row)) {
        issues.push(createIssue(loc(`repos[${i}]`), typeof row, 'repos 条目必须是四元组数组'));
        return;
      }
      if (row[3] && draftIds.has(row[3])) {
        issues.push(createIssue(loc(`repos[${i}][3]`), row[3], '开源仓库搜索索引泄漏了草稿笔记 ID'));
      } else if (row[3] && !publishedMap.has(row[3])) {
        issues.push(createIssue(loc(`repos[${i}][3]`), row[3], '开源仓库搜索索引关联了不存在的公开笔记 ID'));
      }
      if (exp) {
        for (let k = 0; k < 4; k++) {
          if (row[k] !== exp[k]) {
            issues.push(createIssue(loc(`repos[${i}][${k}]`), row[k], `仓库索引 repos[${i}][${k}] 与最新数据不一致`));
          }
        }
      }
    });
    if (actual.repos.length && distResult?.pagesByRoute?.size && !distResult.pagesByRoute.has('/opensource')) {
      issues.push(createIssue(loc('repos'), '/opensource', '仓库搜索跳转目标页面 /opensource 不存在'));
    }
  }

  // 5. Check devlogs & /devlog jump
  if (!Array.isArray(actual.devlogs)) {
    issues.push(createIssue(loc('devlogs'), typeof actual.devlogs, 'devlogs 必须是数组'));
  } else {
    if (actual.devlogs.length !== expected.devlogs.length) {
      issues.push(createIssue(loc('devlogs'), actual.devlogs.length, `搜索索引短记数量（${actual.devlogs.length}）与最新数据（${expected.devlogs.length}）不一致`));
    }
    actual.devlogs.forEach((d, i) => {
      const exp = expected.devlogs[i];
      if (!exp) return;
      for (const k of ['id', 'date', 'tag', 'source', 'title', 'issue', 'fix']) {
        if (d?.[k] !== exp[k]) {
          issues.push(createIssue(loc(`devlogs[${i}].${k}`), d?.[k], `开发短记索引 devlogs[${i}].${k} 已过期`));
        }
      }
      if (d?.id && distResult?.pagesByRoute?.size && !distResult.pagesByRoute.has(`/devlog/${d.id}`)) {
        issues.push(createIssue(loc(`devlogs[${i}].id`), `/devlog/${d.id}`, '开发短记详情跳转页面在构建目录中不存在'));
      }
    });
    if (actual.devlogs.length && distResult?.pagesByRoute?.size && !distResult.pagesByRoute.has('/devlog')) {
      issues.push(createIssue(loc('devlogs'), '/devlog', '短记搜索跳转目标页面 /devlog 不存在'));
    }
  }

  // 5b. Check cheatsheets & /cheatsheets/<id> jump
  if (Array.isArray(expected.cheatsheets) && expected.cheatsheets.length > 0) {
    if (!Array.isArray(actual.cheatsheets)) {
      issues.push(createIssue(loc('cheatsheets'), typeof actual.cheatsheets, 'cheatsheets 必须是数组'));
    } else {
      if (actual.cheatsheets.length !== expected.cheatsheets.length) {
        issues.push(createIssue(loc('cheatsheets'), actual.cheatsheets.length, `搜索索引速查表数量（${actual.cheatsheets.length}）与最新数据（${expected.cheatsheets.length}）不一致`));
      }
      actual.cheatsheets.forEach((c, i) => {
        const exp = expected.cheatsheets[i];
        if (!exp) return;
        for (const k of ['id', 'title', 'category', 'summary']) {
          if (c?.[k] !== exp[k]) {
            issues.push(createIssue(loc(`cheatsheets[${i}].${k}`), c?.[k], `速查表索引 cheatsheets[${i}].${k} 已过期`));
          }
        }
        if (c?.id && distResult?.pagesByRoute?.size && !distResult.pagesByRoute.has(`/cheatsheets/${c.id}`)) {
          issues.push(createIssue(loc(`cheatsheets[${i}].id`), `/cheatsheets/${c.id}`, '速查表搜索跳转页面在构建目录中不存在'));
        }
      });
    }
  }

  // 5c. Check glossary & /glossary#<id> jump
  if (Array.isArray(expected.glossary) && expected.glossary.length > 0) {
    if (!Array.isArray(actual.glossary)) {
      issues.push(createIssue(loc('glossary'), typeof actual.glossary, 'glossary 必须是数组'));
    } else {
      if (actual.glossary.length !== expected.glossary.length) {
        issues.push(createIssue(loc('glossary'), actual.glossary.length, `搜索索引词典数量（${actual.glossary.length}）与最新数据（${expected.glossary.length}）不一致`));
      }
      const glossaryPage = distResult?.pagesByRoute?.get('/glossary');
      actual.glossary.forEach((g, i) => {
        const exp = expected.glossary[i];
        if (!exp) return;
        for (const k of ['id', 'term', 'category', 'summary']) {
          if (g?.[k] !== exp[k]) {
            issues.push(createIssue(loc(`glossary[${i}].${k}`), g?.[k], `技术词典索引 glossary[${i}].${k} 已过期`));
          }
        }
        if (g?.id && glossaryPage && !glossaryPage.anchors.has(g.id)) {
          issues.push(createIssue(loc(`glossary[${i}].id`), `/glossary#${g.id}`, `技术词典页面缺少预期锚点 #${g.id}`));
        }
      });
    }
  }

  // 6. Check picks & search jump href
  if (!Array.isArray(actual.picks)) {
    issues.push(createIssue(loc('picks'), typeof actual.picks, 'picks 必须是数组'));
  } else {
    if (actual.picks.length !== expected.picks.length) {
      issues.push(createIssue(loc('picks'), actual.picks.length, `搜索索引推荐数量（${actual.picks.length}）与最新数据（${expected.picks.length}）不一致`));
    }
    actual.picks.forEach((p, i) => {
      const exp = expected.picks[i];
      if (exp) {
        for (const k of ['id', 'name', 'subtitle', 'category', 'year', 'summary', 'href']) {
          if (p?.[k] !== exp[k]) {
            issues.push(
              createIssue(
                loc(`picks[${i}].${k}`),
                p?.[k],
                `精选推荐索引 picks[${i}].${k} 与最新数据不一致（最新应为 ${JSON.stringify(exp[k])}）`,
              ),
            );
          }
        }
      }
      if (p?.href) {
        const where = loc(`picks[${i}].href`);
        validators.checkLink(p.href, '/', where, { allowDraft: false });
        if (distResult?.pagesByRoute?.size) {
          try {
            const target = localTarget(p.href, '/', '/');
            if (target) {
              const cleanPath = target.path === '/' ? '/' : target.path.replace(/\/$/, '');
              const targetPage = distResult.pagesByRoute.get(target.path) || distResult.pagesByRoute.get(cleanPath);
              if (!targetPage) {
                issues.push(createIssue(where, p.href, `搜索推荐跳转页面 ${target.path} 在构建目录中不存在`));
              } else if (target.hash && !targetPage.anchors.has(target.hash)) {
                issues.push(createIssue(where, p.href, `搜索推荐跳转目标 ${targetPage.relFile} 缺少锚点 #${target.hash}`));
              }
            }
          } catch (error) {
            issues.push(createIssue(where, p.href, error.message));
          }
        }
      }
    });
  }

  // 7. Check goals & /goals jump
  if (!actual.goals || typeof actual.goals !== 'object') {
    issues.push(createIssue(loc('goals'), typeof actual.goals, 'goals 必须是对象'));
  } else {
    if (actual.goals.year !== expected.goals.year) {
      issues.push(createIssue(loc('goals.year'), actual.goals.year, `年度目标年份索引已过期（最新应为 ${expected.goals.year}）`));
    }
    if (!Array.isArray(actual.goals.items)) {
      issues.push(createIssue(loc('goals.items'), typeof actual.goals.items, 'goals.items 必须是数组'));
    } else {
      if (actual.goals.items.length !== expected.goals.items.length) {
        issues.push(createIssue(loc('goals.items'), actual.goals.items.length, '年度目标索引条目数与最新数据不一致'));
      }
      actual.goals.items.forEach((g, i) => {
        const exp = expected.goals.items[i];
        if (!exp) return;
        for (const k of ['tag', 'status', 'title', 'detail']) {
          if (g?.[k] !== exp[k]) {
            issues.push(createIssue(loc(`goals.items[${i}].${k}`), g?.[k], `年度目标索引 goals.items[${i}].${k} 已过期`));
          }
        }
      });
      if (actual.goals.items.length && distResult?.pagesByRoute?.size && !distResult.pagesByRoute.has('/goals')) {
        issues.push(createIssue(loc('goals'), '/goals', '年度目标搜索跳转页面 /goals 不存在'));
      }
    }
  }

  return issues;
}

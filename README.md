<div align="center">

<img src="./public/assets/mark.svg" width="84" height="84" alt="Aurora Logo" />

# Aurora · 生存与认知

> 一款基于 Astro 7 构建的中文技术知识库与个人博客 —— 零前端框架运行时、100% 离线本地字体、支持 Obsidian 9 大内容集合一键发布与纯本地个人学习中心。

![Node.js >= 22.23.4](https://img.shields.io/badge/Node.js-%3E%3D22.23.4-339933?style=flat-square&logo=node.js&logoColor=white)
![Astro 7](https://img.shields.io/badge/Astro-7.5-FF5D01?style=flat-square&logo=astro&logoColor=white)
![TypeScript 5.8](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Zero Runtime](https://img.shields.io/badge/UI-Native%20CSS%20%26%20TS-235DA3?style=flat-square)
![Offline Fonts](https://img.shields.io/badge/Fonts-100%25%20Local%20Subsets-152134?style=flat-square)

[**操作手册**](./docs/OPERATIONS.md) ·
[**设计规范**](./DESIGN.md) ·
[**工程规范**](./CLAUDE.md) ·
[**写作模板**](./docs/templates/) ·
[**GitHub · vcsos**](https://github.com/vcsos)

</div>

---

⚡ **极致轻量与零外链**：110 个压缩静态 HTML 页面、零前端框架运行时、`@fontsource` 自托管全字库分片（宋体按需懒加载不阻塞首屏），全程不依赖外部 CDN 与数据库。

🎨 **东方纸感与钢笔版画美学**：三层原生 CSS，提供浅色 / 暖白 / 深色纸张与统一 128×128 四色排线 SVG 主题插图。

📚 **纯本地个人学习中心**：内置 `/study` 近 365 天阅读足迹热力图、继续阅读、路线进度、划线批注、待复习与 JSON 跨设备备份恢复。

✍️ **Obsidian 全链路自动化**：全站 9 大独立 Markdown 内容集合，一条命令自动转换双链、压缩去重 WebP 图片、生成搜索索引并执行发布前全链路审计。

> [!TIP]
> **Aurora · 生存与认知** 将 Java 后端、AI 应用（RAG / Agent）、数据库与缓存、开发工具四类系统笔记，与知链睿答、UniAuth 实战项目、交互实验室及每日开发短记整合在同一套可检索的知识网络中。
>
> 站点采用标准 Astro 7 静态多页架构（MPA），支持域名根路径与子路径（如 `--base /aurora`）无缝部署，可直接托管于 Cloudflare Pages、Vercel、GitHub Pages 或任意轻量云服务器。

---

## 🗺️ 站点架构

```text
Aurora · 生存与认知
├── 首页 /
│   ├── 精选文章 & 最近更新
│   ├── 继续阅读（首屏智能续读条）
│   └── 今日复习（联动待复习清单）
├── 技术笔记
│   ├── 全部文章 (/notes) · 分类 (/notes/category/<dir>) · 标签 (/tags)
│   ├── 学习路线 (/paths)
│   ├── 技术专题 (/series)
│   ├── 速查手册 (/cheatsheets)
│   └── 技术词典 (/glossary)
├── 实战项目
│   ├── 项目手记 (/projects)
│   ├── 开源项目 (/opensource)
│   ├── 开发短记 (/devlog)
│   └── 交互实验 (/labs)        # RAG 切分模拟 / Redis 延迟双删推演 / SSE 延迟对比
├── 精选推荐 (/picks)           # AI 编程 / 效率开发 + 独立使用分享指南
├── 关于
│   ├── 关于 Aurora (/about)
│   ├── 目前工作 (/now)
│   ├── 年度目标 (/goals)
│   └── 更新记录 (/changelog)
└── 全局快捷入口（顶栏 & Ctrl+K / ⌘K）
    ├── 全文搜索（覆盖笔记章节、词典、速查手册、短记、项目、仓库、推荐、目标）
    ├── 我的收藏 & 阅读历史
    └── 我的学习 (/study)
        ├── 学习进度 & 365 天阅读足迹 (#progress)
        ├── 划线批注 (#highlights)
        ├── 待复习清单 (#review)
        └── 本地 JSON 数据备份与恢复 (#backup)
```

---

## ✨ 功能特性

### 📖 沉浸阅读与排版体验
- [x] **三栏阅读版心** — 左侧同类目录、居中宽正文（1560px 外框 / 979px 中栏，与 Aa 宽度三档清晰拉开梯度）、右侧细线目录树与章节搜索
- [x] **Aa 阅读偏好面板** — 实时调节字号（14–24px）、目录展开模式、正文字体（无衬线 Noto Sans SC / 宋体 Noto Serif SC）、行间距、段间距、阅读宽度（舒适 / 标准 / 全宽）、纯白 / 暖白 / 深色纸张与链接风格
- [x] **固定章节锚点** — 二、三级标题支持 `{#stable-id}` 永久锚点并自动兼容历史 `#partN` 链接，改标题不失效
- [x] **划词互动与金句卡** — 正文选字浮现「划线 / 批注 / 生成金句卡」，支持 Canvas 本地导出 PNG 与剪贴板复制
- [x] **文章双向链接与知识关联** — 构建期自动汇聚反向引用笔记、所属专题、学习路线位置、项目手记、开发短记、工具指南与开源仓库
- [x] **文章纠错与反馈** — 文末提供「提交纠错 / 联系作者」，自动预填当前章节锚点；支持公开仓库 GitHub Issue 草稿与私有仓库复制/邮件双模式
- [x] **打印与 PDF 友好** — 浏览器打印自动隐藏导航、关联区与纠错栏，并展开折叠代码块

### 🧠 个人学习与交互实验
- [x] **我的学习 `/study`** — 无需账号与后端，聚合 365 天阅读足迹、继续阅读、学习路线完成度、文章与章节收藏、划线批注、待复习及失效记录清理
- [x] **跨标签同步与备份** — 同源标签页自动同步主题、进度、收藏与偏好；支持 5 MB 内 JSON 导出、合并/替换导入与导入前自动快照回滚
- [x] **交互实验 `/labs`** — 纯原生 TS 实现 RAG 文档切分重叠窗口模拟器、Redis 延迟双删并发时序推演器、同步返回 vs SSE 首字延迟对比器
- [x] **智能中英文检索** — `Ctrl+K / ⌘K` 自动切分中英文与数字边界（如 `redis缓存穿透`、`springboot`），按标题/章节/摘要/正文词频排序并直达命中章节

### 🛠️ 内容工程与长期维护
- [x] **9 大独立 Markdown 内容集合** — 所有内容型页面均由 Astro Content Layer + Zod Schema 强类型驱动，日常维护无需修改代码
- [x] **Obsidian 一键导入与图片压缩** — 自动解析 `[[双链]]`、用 Sharp 压缩转 WebP（默认最大宽 1600px / 质量 82 / 去 EXIF）、按 SHA-256 去重并严格隔离草稿图片
- [x] **全字库自托管中文字体** — 通过 `@fontsource-variable/noto-sans-sc` / `noto-serif-sc` 由 Astro 直接打包为 `/_astro/*.woff2` 按需分片，无需 Python 或手动切字，100% 离线可控。仅在 Aa 选中宋体或恢复已存宋体偏好时请求宋体 CSS
- [x] **分享与收录** — 全站默认封面与每篇公开笔记的 1200×630 钢笔版画图自动生成，Open Graph、Twitter 大图卡和 Article 共用图片地址。学习中心使用 `noindex, nofollow` 并从站点地图排除
- [x] **增量发布** — 压缩 HTML，按路径与 SHA-256 复用未变内容。远端组装完整新版本并逐文件校验，再切换和检查站点
- [x] **发布前全链路自动审计** — `npm run audit` 自动校验源文件、Zod 字段、重复 ID、托管 WebP 哈希、站内锚点、知识图谱、搜索索引一致性及 CSS 本地资源

---

## 🚀 快速开始

### 环境要求
- **Node.js** `>= 22.23.4`（已用 Node.js 24 验证）
- **npm**（随 Node.js 安装）

### 本地开发

```powershell
# 1. 安装前端依赖
npm ci

# 2. 生成初始全文搜索索引
npm run search:index

# 3. 启动本地开发服务（默认 http://localhost:4321）
npm run dev
```

需要预览未公开草稿（`draft: true`）时，可运行 `npm run dev:drafts`。

### 线上静态部署（正式域名 `https://aauroral.cn`）

本站点为纯静态产物（输出目录 `dist/`），构建时自动生成全站 Canonical / Open Graph / JSON-LD 及 `/robots.txt`、`/sitemap.xml`、`/rss.xml`：

| 平台 / 方式 | 构建 / 发布命令 | 输出目录 | 说明 |
| --- | --- | --- | --- |
| **国内云服务器（Nginx / Caddy，推荐）** | 按 [部署手册](./docs/OPERATIONS.md) 准备专用账号，复制 `.env.deploy.example` 为 `.env.deploy` 后运行 `powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1` | `dist` | 提供 [Nginx 配置](./docs/deploy/nginx-aauroral.conf) 与 [Caddyfile](./docs/deploy/Caddyfile)；自动原子切换并保留 `.prev` 回滚目录；`.env.deploy`、证书私钥已被 `.gitignore` 严格隔离不进 Git；备案号填在 [src/data/footer-filing.html](./src/data/footer-filing.html) |
| **Cloudflare Pages / Vercel / Netlify** | `npm run build:only`（或本地构建上传 `dist/`） | `dist` | 零服务器成本、自动 HTTPS 与全球 CDN |
| **子路径部署（如 `/aurora`）** | `npm run build -- --base /aurora` | `dist` | 可用 `npm run audit -- --dist --base /aurora` 复查全部链接、SEO 端点与资源前缀 |

构建后可在 `dist/og/default.png` 和 `dist/og/notes/<id>.png` 查看封面。首次发布自动上传全部文件，后续按变更打包。`-DryRun` 不连接服务器，可配合 `-BaselineDir .astro/previous` 对比上次产物。强制全量使用 `-Full`。升级时同步更新 Nginx 或 Caddy 配置中的阅读器 CSP 哈希，详见 [操作手册](./docs/OPERATIONS.md)。

---

## ✍️ Obsidian 写作与 9 大内容集合

全站所有内容型界面均已迁移至 `src/content/` 下的 **9 个独立 Markdown 内容集合**，在 Obsidian 写好笔记后即可通过 `npm run import:obsidian` 一键写入（Windows 亦支持直接将 `.md` 拖到 [scripts/import-obsidian.cmd](./scripts/import-obsidian.cmd)）：

| 集合目录 | 对应页面 | 导入参数 `--type` | 写作模板 |
| --- | --- | --- | --- |
| `src/content/notes/` | 技术笔记 `/notes/<id>` | `--type note`（默认） | [aurora-note.md](./docs/templates/aurora-note.md) |
| `src/content/devlogs/` | 开发短记 `/devlog` · `/devlog/<id>` | `--type devlog` | [aurora-devlog.md](./docs/templates/aurora-devlog.md) |
| `src/content/cheatsheets/` | 速查手册 `/cheatsheets/<id>` | `--type cheatsheet` | [aurora-cheatsheet.md](./docs/templates/aurora-cheatsheet.md) |
| `src/content/projects/` | 实战项目 `/projects/<id>` | `--type project` | `src/content/projects/*.md` |
| `src/content/glossary/` | 技术词典 `/glossary` | `--type glossary` | [aurora-glossary.md](./docs/templates/aurora-glossary.md) |
| `src/content/changelog/` | 更新记录 `/changelog` | `--type changelog` | [aurora-changelog.md](./docs/templates/aurora-changelog.md) |
| `src/content/picks/` | 精选推荐与指南 `/picks/<id>` | `--type pick` | [aurora-pick.md](./docs/templates/aurora-pick.md) |
| `src/content/opensource/` | 开源项目 `/opensource` | `--type opensource` | [aurora-opensource.md](./docs/templates/aurora-opensource.md) |
| `src/content/pages/` | 关于 / 目前工作 / 年度目标 | `--type page` | [aurora-page.md](./docs/templates/aurora-page.md) |

### 常用导入与发布示例

```powershell
# 预览并导入一篇专题技术笔记（默认草稿）
npm run import:obsidian -- "E:\Aurora-writing\notes\rag-chunk.md" --dir ai --series rag-and-agent --series-order 3 --tags "RAG,文档切分" --difficulty intermediate --dry-run
npm run import:obsidian -- "E:\Aurora-writing\notes\rag-chunk.md" --dir ai --series rag-and-agent --series-order 3 --tags "RAG,文档切分" --difficulty intermediate --draft

# 发布或撤回技术笔记
npm run notes -- drafts
npm run notes -- publish rag-chunk
npm run notes -- draft rag-chunk

# 直接发布一条 TIL 开发短记 / 词典词条 / 更新记录
npm run import:obsidian -- "E:\Aurora-writing\til\redis-cache.md" --type devlog --tag "Java 与缓存" --related "redis-core" --publish
npm run import:obsidian -- "E:\Aurora-writing\glossary\rerank.md" --type glossary --dir ai --publish
npm run import:obsidian -- "E:\Aurora-writing\changelog\v4-6.md" --type changelog --version "v4.6" --publish
```

---

## ⚙️ 文章 Frontmatter 与 Markdown 扩展

### 技术笔记 Frontmatter 示例

```yaml
---
title: "RAG 的两条路径：建索引与查片段"
shortTitle: "RAG 建索引与查片段"
rawTitle: "RAG 的两条路径：建索引与查片段"
dir: "ai"                          # java | ai | database | tools
date: "2026-06-03"
updated: "2026-12-31"              # 可选，修订日期（文章作者栏显示首发与修订双日期）
env: "Spring AI 1.0 · pgvector"    # 可选，技术环境版本
minutes: 10
intro: "一份文档先被拆开，问题却是后来才提出的。顺着这两条路径，看看一段原文怎样出现在回答里。"
tags:
  - RAG
  - 文档切分
  - 向量检索
series: "rag-and-agent"            # 可选，归属技术专题 ID
seriesOrder: 2                     # 可选，专题内顺序编号
difficulty: "intermediate"         # 可选：beginner | intermediate | advanced
featuredOrder: 1                   # 可选，首页与空搜索框精选推荐位次
featuredTitle: "RAG 的两条路径，建索引与查片段"
featuredIntro: "一份文档先被拆开，问题却是后来才提出的。"
author: "Aurora"
license: true
draft: false
---
```

### Markdown 扩展能力
- **固定章节链接**：在标题末尾写 `{#custom-id}`（如 `## 文档切分 {#document-splitting}`），生成永久 URL 锚点。
- **Callout 提示框**：支持 GitHub 风格 `> [!NOTE]`、`> [!TIP]`、`> [!IMPORTANT]`、`> [!WARNING]`、`> [!CAUTION]`，自动渲染中文标题与单色图标。
- **增强代码块**：支持 `title="文件名"`、`{2,4-6}` 行高亮、`group="分组名"` 代码标签组、超过 28 行自动折叠、自动换行开关、一键复制纯源码与全屏查看。
- **表格与配图**：自动读取本地图片真实宽高避免 CLS、懒加载、独立成段配图自动接入灯箱放大查看器。

---

## 📁 项目目录结构

```text
E:\AIAuroral-guide/
├── src/
│   ├── content/              # 9 大独立 Markdown 内容集合（notes / devlogs / projects / ...）
│   ├── content.config.ts     # Astro Content Layer 集合与 Zod Schema 注册
│   ├── data/                 # 站点全局配置（site.ts / pick-art.ts / footer-filing.html / legacy-anchors.json）
│   ├── layouts/              # BaseLayout.astro（外壳）与 PostLayout.astro（三栏阅读器）
│   ├── components/           # 导航、文章行、搜索栏、项目演示、BaseHtml 路径适配器等
│   ├── pages/                # Astro 静态多页路由
│   ├── plugins/              # 构建期 Markdown / Rehype / Shiki 语义高亮插件
│   ├── scripts/              # 原生 TypeScript 交互模块（按页按需加载）
│   ├── styles/               # 三层原生 CSS（style.css / pages.css / reader.css）
│   ├── utils/                # 目录、章节、知识图谱、学习数据、纠错草稿、实验模拟等纯函数
│   └── note-images/          # Obsidian 导入的 SHA-256 托管 WebP 图片库
├── public/
│   ├── assets/               # JetBrains Mono 等宽字体、128×128 钢笔版画 SVG 图标、文章配图、二维码
│   └── search-index.json     # 构建期生成的全文检索索引
├── scripts/                  # 导入器、搜索索引、笔记状态、敏感文件门禁、增量打包、发布前审计与安全部署脚本
├── tests/                    # Node 原生自动化回归测试套件（57 项测试）与部署脚本 Shell 测试
├── docs/                     # 操作手册（OPERATIONS.md）、云服务器部署配置（deploy/）与写作模板
├── .github/workflows/ci.yml  # GitHub Actions 持续集成（类型检查 / 敏感文件检查 / 审计 / 构建 / 测试）
├── .env.deploy.example       # 云服务器部署参数模板（本地真实 .env.deploy 已忽略不入库）
├── DESIGN.md                 # 唯一前端设计规范与钢笔版画插图规范
└── CLAUDE.md                 # 工程红线与维护约定
```

---

## 🛠️ 常用脚本指令

下列命令均在项目根目录执行：

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器（`http://localhost:4321`） |
| `npm run dev:drafts` | 启动含草稿预览的开发服务器 |
| `npm run build` | 全链路发布构建：源检查 → 重建搜索索引 → Astro 静态构建 → 产物完整性与索引审计 |
| `npm run build:only` | 快速 Astro 编译（仍执行产物审计） |
| `npm run preview` | 本地预览 `dist/` 静态构建产物 |
| `npm run check` | 运行 `astro sync && astro check` 全量类型检查 |
| `npm run audit` | 只读审计源文件、站内链接、托管图片、搜索索引及已构建的 `dist/` |
| `npm test` | 运行全部 57 项自动化单元测试与集成回归测试 |
| `npm run search:index` | 手动重建 `public/search-index.json` |
| `node scripts/check-secrets.mjs` | 检查仓库与暂存区是否存在被误提交的密钥、证书、`.env.deploy` 或交接文件 |
| `npm run import:obsidian -- <路径> [选项]` | 从 Obsidian 一键导入任意 9 类内容集合并压缩去重配图 |
| `npm run notes -- <list\|drafts\|publish\|draft> [id] [--type <类型\|all>]` | 查看全部或指定集合的公开/草稿清单，或一键切换任意集合的发布/草稿状态 |
| `powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun` | 本地全量演练（敏感检查 → 类型检查 → 构建 → 57 项测试 → 审计 → 打包，不连接服务器） |
| `powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1` | 经专用 `aurora-deploy` 账户执行 SHA-256 增量打包、校验与原子发布（`-Full` 强制全量） |

---

## 📄 许可与联系

- **文章内容**：默认采用 **CC BY-NC-SA 4.0** 知识共享协议（可在单篇 Frontmatter 中通过 `license: false` 单独关闭）。
- **本地字体**：Noto Sans SC / Noto Serif SC 通过 `@fontsource-variable/*` 自托管打包，代码使用 JetBrains Mono；原始许可文件存放于 `public/assets/fonts/`。
- **联系作者**：GitHub [@vcsos](https://github.com/vcsos) · Email `auroral.life@outlook.com`

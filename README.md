<div align="center">

<img src="./public/assets/mark.svg" width="84" height="84" alt="Aurora Logo" />

# Aurora · 生存与认知

> 基于 **Astro 7** 构建的中文技术知识库与个人博客 —— 零前端框架运行时、100% 本地自托管字体、原生 Speculation Rules 瞬开体验、响应式 `800w` WebP 配图、Obsidian 9 大内容集合一键工作流与纯本地个人学习中心。

![Node.js >= 22.23.4](https://img.shields.io/badge/Node.js-%3E%3D22.23.4-339933?style=flat-square&logo=node.js&logoColor=white)
![Astro 7.5](https://img.shields.io/badge/Astro-7.5-FF5D01?style=flat-square&logo=astro&logoColor=white)
![TypeScript 5.8](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Biome 2](https://img.shields.io/badge/Lint-Biome%202-60A5FA?style=flat-square)
![Zero Runtime](https://img.shields.io/badge/UI-Native%20CSS%20%26%20TS-235DA3?style=flat-square)
![Offline Fonts](https://img.shields.io/badge/Fonts-100%25%20Self--Hosted-152134?style=flat-square)

[**在线域名（筹备中）**](https://aauroral.cn) ·
[**操作手册**](./docs/OPERATIONS.md) ·
[**设计规范**](./DESIGN.md) ·
[**工程规范**](./CLAUDE.md) ·
[**写作模板**](./docs/templates/) ·
[**GitHub · vcsos**](https://github.com/vcsos)

</div>

---

⚡ **极致性能与零外链**：压缩静态 MPA 页面、零前端框架运行时、原生 **Speculation Rules** 悬停预渲染、`@fontsource` 全字库自托管分片（宋体按需懒加载不阻塞首屏）、文章宽图自动生成 **`800w` 响应式 WebP `srcset`** 且正文首图开启 `fetchpriority="high"`。

🎨 **东方纸感与钢笔版画美学**：三层原生 CSS，提供浅色 / 暖白 / 深色纸张与统一 `128×128` 四色 35° 斜排线 SVG 主题插图。

📚 **纯本地个人学习中心**：内置 `/study` 近 365 天阅读足迹热力图、继续阅读、路线进度、划线批注、待复习与跨标签/JSON 备份恢复。

🔒 **纵深安全与增量发布**：Markdown 安全策略白名单、严格 SHA-256 哈希 CSP（零 `unsafe-inline`）、Nginx/Caddy 反爬虫与配图防盗链、`fail2ban` 联动封禁、双 SSH 账户权限隔离与 SHA-256 增量原子发布。

✍️ **Obsidian 全链路自动化**：全站 9 大独立 Markdown 内容集合 + 精简纯配置 `src/data/site.ts`，一条命令完成双链解析、Sharp WebP 压缩去重、全文索引与全链路构建审计。

> [!TIP]
> **Aurora · 生存与认知** 将 Java 后端、AI 应用（RAG / Agent）、数据库与缓存、开发工具四类系统笔记，与知链睿答、UniAuth 实战项目、交互实验室、技术词典、速查手册及每日开发短记整合在同一套可双向检索的知识网络中。
>
> 站点采用标准 Astro 7 静态多页架构（MPA），同时兼容域名根路径（`https://aauroral.cn`）与子路径（如 `--base /aurora`）无损部署。

---

## 🖼️ 界面实拍预览

<p align="center">
  <img src="./docs/images/home-light.webp" alt="Aurora 首页浅色预览" width="100%" />
</p>
<p align="center"><sub>首页 · 东方纸感底色 + 交互式极光星云 + 快捷搜索 + 钢笔版画分类书架 + 今日复习</sub></p>

| 三栏宽屏阅读器（亮色纸张） | 深色护眼模式（暗色纸张） |
| :---: | :---: |
| <img src="./docs/images/reader-light.webp" alt="三栏宽屏阅读器浅色界面" /> | <img src="./docs/images/reader-dark.webp" alt="三栏宽屏阅读器暗色界面" /> |
| 左侧同类目录 + 居中宽版正文 + 右侧细线目录树与章节搜索 | 独立深色变量体系，对比度通过 WCAG AA，无闪烁防白屏切换 |

| 个人学习中心 `/study`（365 天足迹） | 跨集合标签知识网 `/tags/Redis` |
| :---: | :---: |
| <img src="./docs/images/study-center.webp" alt="个人学习中心与365天阅读足迹热力图" /> | <img src="./docs/images/tags-cross.webp" alt="跨集合标签聚合页展示笔记、短记与速查手册" /> |
| 纯本地记录已读、续读、收藏、划线批注、待复习与 JSON 备份恢复 | 同一标签自动分栏聚合「技术笔记 / 开发短记（TIL）/ 速查手册」 |

<p align="center">
  <img src="./docs/images/labs-cards.webp" alt="钢笔版画卡牌交互实验室" width="88%" />
</p>
<p align="center"><sub>交互实验 <code>/labs</code> · 128×128 四色 35° 斜排线钢笔版画插图 + RAG 文档切分 / Redis 延迟双删 / SSE 延迟实时模拟</sub></p>

---

## 🏗️ 系统全链路架构与部署拓扑

### 内容工程与构建质量门禁

<p align="center">
  <img src="./docs/images/architecture-overview.svg" alt="Aurora 系统全链路架构图" width="100%" />
</p>

### 国内云服务器双 SSH 安全部署与零脚本统计

<p align="center">
  <img src="./docs/images/deploy-pipeline.svg" alt="Aurora 双 SSH 安全部署与 GoAccess 零脚本统计拓扑图" width="100%" />
</p>

---

## 🗺️ 站点信息架构

```text
Aurora · 生存与认知 (https://aauroral.cn)
├── 首页 /                              # WebSite + Person JSON-LD
│   ├── 精选文章 & 最近更新
│   ├── 继续阅读（首屏智能续读条）
│   └── 今日复习（联动待复习清单）
├── 技术笔记
│   ├── 全部文章 (/notes) · 分类 (/notes/category/<dir>) · 标签 (/tags)
│   ├── 学习路线 (/paths)
│   ├── 技术专题 (/series)
│   ├── 速查手册 (/cheatsheets)         # TechArticle + BreadcrumbList JSON-LD
│   └── 技术词典 (/glossary)
├── 实战项目
│   ├── 项目手记 (/projects)
│   ├── 开源项目 (/opensource)
│   ├── 开发短记 (/devlog)              # TechArticle + BreadcrumbList JSON-LD
│   └── 交互实验 (/labs)                # RAG 切分模拟 / Redis 延迟双删推演 / SSE 延迟对比
├── 精选推荐 (/picks)                   # AI 编程 / 效率开发 + 独立使用分享指南
├── 关于
│   ├── 关于 Aurora (/about)
│   ├── 目前工作 (/now)
│   ├── 年度目标 (/goals)
│   └── 更新记录 (/changelog)
└── 全局快捷入口（顶栏、页脚与 Ctrl+K / ⌘K）
    ├── 全文搜索（覆盖笔记章节、词典、速查手册、短记、项目、仓库、推荐、目标）
    ├── 我的收藏 & 阅读历史
    ├── RSS 订阅 (/rss.xml) · Sitemap (/sitemap.xml)
    └── 我的学习 (/study，noindex)
        ├── 学习进度 & 365 天阅读足迹 (#progress)
        ├── 划线批注 (#highlights)
        ├── 待复习清单 (#review)
        └── 本地 JSON 数据备份与恢复 (#backup)
```

---

## ✨ 核心特性一览

### 📖 沉浸阅读与瞬开体验
- [x] **三栏宽屏阅读版心** — 左侧同类目录、居中宽正文（`1560px` 外框 / `979px` 中栏，与 Aa 三档宽度清晰拉开梯度）、右侧细线目录树与章节搜索
- [x] **Aa 阅读偏好面板** — 实时调节字号（14–24px）、目录展开模式、正文字体（无衬线 Noto Sans SC / 按需懒加载宋体 Noto Serif SC）、行间距、段间距、阅读宽度（舒适 / 标准 / 全宽）、纯白 / 暖白 / 深色纸张与链接风格
- [x] **原生 Speculation Rules 预渲染** — 保持 MPA 稳定性同时，鼠标悬停站内页面时由浏览器温和预渲染（`eagerness: "moderate"`），实现接近 0 ms 的丝滑跳转
- [x] **响应式 `800w` WebP 配图与 LCP 优化** — 宽幅文章配图自动在构建期生成 `800w` 移动端轻量变体并输出 `srcset` / `sizes`，正文首图自动启用 `fetchpriority="high"`，灯箱点击仍查看原尺寸大图
- [x] **固定章节锚点 & 双向知识图谱** — 二、三级标题支持 `{#stable-id}` 永久锚点并兼容历史 `#partN`；构建期自动聚合反向链接、专题、路线、项目、短记、指南与开源仓库
- [x] **划词批注、金句卡与文章纠错** — 正文选字浮现「划线 / 批注 / 生成金句卡」（本地 Canvas 导出 PNG）；文末「提交纠错」自动携带章节锚点直达 `vcsos/Auroral-guide` GitHub Issue 草稿
- [x] **窗口式全站代码块** — 覆盖全部 9 大 Markdown 集合：三色窗口圆点 + 居中语言/文件名 + 右侧一键复制、默认开启竖线分隔行号槽与整行悬停高亮，浅/暖/深三纸张语义语法高亮均通过 WCAG AA
- [x] **全站图片居中铁律 & 实战项目教程** — 正文图片在笔记、实战项目、短记与速查手册中统一水平居中（小图不拉伸、宽图等比居中）；内置本项目完整六阶段开发手记 `/projects/aurora` 与钢笔版画工程图解

### 🧠 个人学习与交互实验
- [x] **我的学习 `/study`** — 纯浏览器本地存储，聚合 365 天阅读足迹热力图、继续阅读、学习路线完成度、文章与章节收藏、划线批注、待复习及失效记录清理
- [x] **跨标签同步与安全备份** — 同源标签页自动同步主题、进度、收藏与偏好；支持 5 MB 内 JSON 导出、合并/替换导入与导入前自动快照回滚
- [x] **钢笔版画卡牌交互实验 `/labs`** — 纯原生 TS 实现 RAG 文档切分重叠窗口模拟器、Redis 延迟双删并发时序推演器、同步返回 vs SSE 首字延迟对比器
- [x] **中英混排全文检索** — `Ctrl+K / ⌘K` 自动识别中英文与数字边界（如 `redis缓存穿透`、`springboot`），按标题/章节/摘要/正文词频排序并直达命中章节

### 🔍 SEO、分发与纵深安全
- [x] **动态 1200×630 OG 封面与完整 JSON-LD** — 基于 `fontkitten` + `sharp` 为全站默认页与每篇公开笔记自动生成钢笔版画 PNG 封面；首页输出 `WebSite` + `Person`，笔记输出 `Article`，短记与速查手册输出 `TechArticle` + `BreadcrumbList`
- [x] **清晰的爬虫与订阅策略** — `/robots.txt` 拦截高耗流量 AI/SEO 爬虫，`/sitemap.xml` 自动排除 `/study/`（页面自身声明 `noindex, nofollow`）；页脚提供可见 `/rss.xml` 直达入口
- [x] **严格 CSP 与内容安全策略** — `remarkContentPolicy` 过滤不安全 Markdown 标签；Nginx/Caddy 启用 SHA-256 哈希 `script-src` + `'inline-speculation-rules'`（零 `unsafe-inline`），叠加恶意 UA/探测路径 `444` 零字节断连、文章配图防盗链、单 IP 分层限流与 `fail2ban`

### 🛠️ 工程化、质量门禁与自动化发布
- [x] **9 大独立 Markdown 集合 + 精简配置** — `src/data/site.ts` 仅保留跨页全局配置（`SHELVES` / `TRACKS` / `SERIES` / `PROFILE`），所有业务内容 100% 归属 `src/content/*`
- [x] **跨集合标签知识网与阅读时长自动校验** — `/tags` 与 `/tags/<tag>` 同时聚合技术笔记、开发短记（TIL）与速查手册并按类型分栏；Obsidian 导入器按中文字数 + 英文词数 + 代码块行数自动估算 `minutes`（支持 `--recalc-minutes`），`audit --source` 自动核对正文体量偏差
- [x] **零前端脚本私密访问统计（GoAccess + 首页密保入口）** — 提供 [setup-goaccess.sh](./docs/deploy/setup-goaccess.sh) 定时解析 Nginx `combined` 访问日志生成图表报表，0 KB 前端统计 JS、0 Cookie；可选 `--enable-web` 经 Nginx Basic Auth（bcrypt + 限流 + `fail2ban`）在首页点击「访问统计」输入密码直达网页报表
- [x] **Biome 2 静态检查 + 自动化测试 + 全链路审计** — `npm run lint`（25 ms 级 lint）、`npm run check`、`npm test`、`npm run audit`、`node scripts/check-secrets.mjs` 全面接入 GitHub Actions CI
- [x] **双 SSH 账户 SHA-256 增量原子发布** — `scripts/deploy-server.ps1` 经非特权 `aurora-deploy` 账户比对远端 SHA-256 清单仅传输变更文件，远端加锁组装校验后原子切换并保留 `.prev` 秒级回滚

---

## 🚀 快速开始

### 环境要求
- **Node.js** `>= 22.23.4`（已用 Node.js 24 验证）
- **npm**（随 Node.js 安装）

### 本地开发

```powershell
# 1. 安装依赖
npm ci

# 2. 生成初始全文搜索索引
npm run search:index

# 3. 启动本地开发服务器（默认 http://localhost:4321）
npm run dev
```

需要预览未公开草稿（`draft: true`）时，可运行 `npm run dev:drafts`。

### 本地全量验收（提交前必跑）

```powershell
npm run lint                                                    # Biome 静态代码检查
npm run check                                                   # Astro 7 + TypeScript 零警告类型检查
npm run build                                                   # 源审计 + 搜索索引 + Astro 静态构建 + 产物审计
npm test                                                        # 全部自动化单元测试与集成回归测试
npm run audit -- --dist                                         # 根路径产物复查
npm run build -- --base /aurora --outDir .astro/subcheck        # 子路径构建复查
npm run audit -- --dist .astro/subcheck --base /aurora          # 子路径产物复查（随后清理 .astro/subcheck）
```

---

## ☁️ 线上静态部署（正式域名 `https://aauroral.cn`）

| 平台 / 方式 | 构建 / 发布命令 | 输出目录 | 说明 |
| --- | --- | --- | --- |
| **国内云服务器（Nginx + acme.sh，推荐）** | 按 [操作手册第 8 节](./docs/OPERATIONS.md#8-国内云服务器上线部署aauroralcn) 准备 `aurora-deploy` 专用账户，复制 `.env.deploy.example` 为 `.env.deploy` 后运行 `powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1` | `dist` | 提供 [Nginx 安全配置](./docs/deploy/nginx-aauroral.conf)、[Caddyfile](./docs/deploy/Caddyfile)、[两阶段初始化脚本](./docs/deploy/init-nginx-acme.sh)、[远端原子切换脚本](./docs/deploy/publish-release.sh) 与 [GoAccess 零脚本统计脚本](./docs/deploy/setup-goaccess.sh)；自动 SHA-256 增量发布并保留 `.prev` 回滚；备案号填在 [src/data/footer-filing.html](./src/data/footer-filing.html) |
| **Cloudflare Pages / Vercel / Netlify** | `npm run build` | `dist` | 零服务器成本、自动 HTTPS 与全球 CDN |
| **子路径部署（如 `/aurora`）** | `npm run build -- --base /aurora` | `dist` | 自动重写站内链接、`srcset`、Speculation Rules 与 SEO 端点前缀 |

> **敏感信息隔离**：`.env.deploy`、`*.pem`、`*.key`、`*.crt` 与交接文档已被 `.gitignore` 与 `scripts/check-secrets.mjs` 双重拦截，绝不会进入 Git。

---

## ✍️ Obsidian 写作与 9 大内容集合

全站 9 类内容均已迁移至 `src/content/` 独立 Markdown 集合，在 Obsidian 写完后可通过 `npm run import:obsidian` 一键写入（Windows 亦支持将 `.md` 直接拖到 [scripts/import-obsidian.cmd](./scripts/import-obsidian.cmd)）：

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

### 常用导入与状态管理示例

```powershell
# 预览并导入一篇专题技术笔记（默认草稿）
npm run import:obsidian -- "E:\Aurora-writing\notes\rag-chunk.md" --dir ai --series rag-and-agent --series-order 3 --tags "RAG,文档切分" --difficulty intermediate --dry-run
npm run import:obsidian -- "E:\Aurora-writing\notes\rag-chunk.md" --dir ai --series rag-and-agent --series-order 3 --tags "RAG,文档切分" --difficulty intermediate --draft

# 查看全部 9 类集合的草稿，或一键切换发布/撤稿状态
npm run notes -- drafts --type all
npm run notes -- publish rag-chunk
npm run notes -- draft rag-chunk

# 直接发布一条 TIL 短记 / 技术词典词条 / 更新记录
npm run import:obsidian -- "E:\Aurora-writing\til\redis-cache.md" --type devlog --tag "Java 与缓存" --related "redis-core" --publish
npm run import:obsidian -- "E:\Aurora-writing\glossary\rerank.md" --type glossary --dir ai --publish
npm run import:obsidian -- "E:\Aurora-writing\changelog\v4-6.md" --type changelog --version "v4.6" --publish
```

---

## 📁 项目目录结构

```text
E:\AIAuroral-guide/
├── src/
│   ├── content/              # 9 大独立 Markdown 内容集合（notes / devlogs / projects / ...）
│   ├── content.config.ts     # Astro 7 Content Layer 集合与 Zod 4 Schema 注册
│   ├── data/                 # 精简站点全局配置（site.ts / pick-art.ts / footer-filing.html / legacy-anchors.json）
│   ├── layouts/              # BaseLayout.astro（外壳 / Speculation Rules / SEO）与 PostLayout.astro（三栏阅读器）
│   ├── components/           # 导航、页脚、文章行、搜索栏、项目演示、BaseHtml 路径适配器等
│   ├── pages/                # 静态路由、OG 封面端点（og/）、托管与响应式图片端点（assets/articles/）、SEO 端点
│   ├── plugins/              # Markdown 安全策略、Rehype 阅读器与响应式图片插件、Shiki 语义高亮转换器
│   ├── scripts/              # 原生 TypeScript 交互模块（按页按需加载）
│   ├── styles/               # 三层原生 CSS（style.css / pages.css / reader.css）
│   ├── utils/                # 章节、知识图谱、响应式图片、OG 封面生成、学习数据、纠错草稿、实验模拟等纯函数
│   └── note-images/          # Obsidian 导入的 SHA-256 托管 WebP 图片库
├── public/
│   ├── assets/               # JetBrains Mono 等宽字体、128×128 钢笔版画 SVG 图标、文章配图、二维码
│   └── search-index.json     # 构建期生成的全文检索索引
├── scripts/                  # 导入器、搜索索引、笔记状态、敏感文件门禁、增量打包、发布前审计与安全部署脚本
├── tests/                    # Node 原生自动化回归测试套件（58 项测试）与部署脚本 Shell 测试
├── docs/                     # 操作手册（OPERATIONS.md）、云服务器部署套件（deploy/）与写作模板（templates/）
├── .github/workflows/ci.yml  # GitHub Actions CI（Biome Lint / 类型检查 / 敏感检查 / 审计 / 构建 / 测试）
├── biome.json                # Biome 2 静态代码检查与格式化配置
├── .env.deploy.example       # 云服务器部署参数模板（真实 .env.deploy 已忽略不入库）
├── DESIGN.md                 # 唯一前端设计规范与钢笔版画插图规范
└── CLAUDE.md                 # 工程红线与维护约定
```

---

## 🛠️ 常用脚本指令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器（`http://localhost:4321`） |
| `npm run dev:drafts` | 启动含草稿预览的开发服务器 |
| `npm run lint` | 运行 Biome 2 静态代码检查（`src` / `scripts` / `tests`） |
| `npm run check` | 运行 `astro sync && astro check` 全量类型检查 |
| `npm run build` | 全链路发布构建：源审计 → 搜索索引 → Astro 静态构建（含 OG 封面与 800w 响应式图）→ 产物完整性审计 |
| `npm run build:only` | 快速 Astro 编译（仍执行产物审计） |
| `npm run preview` | 本地预览 `dist/` 静态构建产物 |
| `npm run audit` | 只读审计源文件、站内链接、托管/响应式图片、SEO/发现性策略、搜索索引及 `dist/` 产物 |
| `npm test` | 运行全部自动化单元测试与集成回归测试 |
| `npm run search:index` | 手动重建 `public/search-index.json` |
| `node scripts/check-secrets.mjs` | 检查仓库与暂存区是否存在被误提交的密钥、证书、`.env.deploy` 或交接文件 |
| `npm run import:obsidian -- <路径> [选项]` | 从 Obsidian 一键导入任意 9 类内容集合并压缩去重配图 |
| `npm run notes -- <list\|drafts\|publish\|draft> [id] [--type <类型\|all>]` | 查看全部或指定集合的公开/草稿清单，或一键切换发布/草稿状态 |
| `powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun` | 本地全量演练（敏感检查 → 类型检查 → 构建 → 全部测试 → 审计 → 增量打包，不连服务器） |
| `powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1` | 经 `aurora-deploy` 执行 SHA-256 增量打包、校验与原子发布（`-Full` 强制全量） |

---

## 📄 许可与联系

- **文章内容**：默认采用 **CC BY-NC-SA 4.0** 知识共享协议（可在单篇 Frontmatter 中通过 `license: false` 单独关闭）。
- **本地字体**：Noto Sans SC / Noto Serif SC 通过 `@fontsource-variable/*` 自托管打包，代码使用 JetBrains Mono；原始许可文件存放于 `public/assets/fonts/`。
- **联系作者**：GitHub [@vcsos](https://github.com/vcsos) · Email `auroral.life@outlook.com`

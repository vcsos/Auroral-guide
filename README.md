# Aurora · 生存与认知

Aurora 是一个用 Astro 构建的中文技术博客。它把 Java 后端、AI 应用、数据库与缓存、开发工具四类笔记，和实际项目中的工程问题放在一起。读者可以从一篇文章开始，也可以沿着学习路线或项目手记找到下一篇。

**写文章、放图片或改页面**，请打开 [操作手册](./docs/OPERATIONS.md)。第一次写作可以直接复制 [Obsidian 笔记模板](./docs/templates/aurora-note.md)、[开发短记模板](./docs/templates/aurora-devlog.md) 或 [速查表模板](./docs/templates/aurora-cheatsheet.md)。

## 站点里有什么

当前版本采用 9 大独立 Markdown 内容集合（`src/content/{notes,devlogs,projects,cheatsheets,glossary,changelog,picks,opensource,pages}/`），日常维护文章、短记、速查手册、词典、项目、开源、推荐、更新记录以及关于/目前工作/年度目标，均可在 Obsidian 直接编写 Markdown 后一键导入。

| 入口 | 读者可以做什么 |
| --- | --- |
| 首页 `/` | 精选文章、最近更新、继续阅读与今日复习，快速检索并直达核心分类、项目与交互实验 |
| 技术笔记 `/notes`、路线 `/paths`、技术专题 `/series`、速查手册 `/cheatsheets`、技术词典 `/glossary` | 按分类、学习路线、专题系列、速查手册与高频术语词典系统查阅 |
| 实战项目 `/projects`、开源 `/opensource`、短记 `/devlog`、交互实验 `/labs` | 浏览知链睿答与 UniAuth 实战案例、TIL 排错记录，并在浏览器里动手调试 RAG 切分、Redis 延迟双删与 SSE 流式延迟 |
| 精选推荐 `/picks` | 按 AI 编程与效率开发找工具，打开官网或阅读站内指南 |
| 关于 `/about`、目前工作 `/now`、年度目标 `/goals`、更新记录 `/changelog` | 查看作者、工具栈、联系方式、近期进展、年度目标与站点更新记录 |
| 全局快捷入口（顶栏与 `Ctrl+K`） | 一键切换全文搜索、我的收藏、阅读历史与「我的学习」（学习进度 `/study#progress`、划线批注 `/study#highlights`、待复习 `/study#review`、数据备份 `/study#backup`） |

全站用 **Ctrl+K / ⌘K** 打开搜索。试试 `redis缓存穿透`、`java线程池` 或 `springboot`，搜索能识别中英文与数字边界，并定位到匹配章节。搜索也覆盖项目、开源仓库、开发短记、推荐和目标。同一浏览器的同源标签页会同步主题、收藏、进度与 Aa 偏好，换设备前可在查找弹窗底部打开[备份与恢复](./docs/OPERATIONS.md#学习数据备份与恢复)，导出 JSON 后在新设备合并或替换记录。

二级、三级标题支持[固定章节链接](./docs/OPERATIONS.md#固定章节链接)，例如 `## 缓存穿透 {#cache-penetration}`。改标题或移动章节时保留 ID，迁移前的 `#part20` 等旧链接仍可访问。

笔记可用 `updated` 和 `env` 标注修订日期与技术版本。代码块、提示框、表格数值对齐、独立配图以及文末的[双向链接与知识关联](./docs/OPERATIONS.md#文章双向链接与知识关联)（反向引用笔记、学习路线位置、项目手记、开发短记、工具指南与开源仓库）均在构建期生成。用浏览器打印或导出 PDF 时会隐藏导航与关联区并展开长代码。

## 从 Obsidian 发布一篇文章

Windows 上可将一篇 `.md` 拖到 [import-obsidian.cmd](./scripts/import-obsidian.cmd)，首次导入会生成草稿。也可以在项目根目录用 PowerShell 操作。下例中的写作库路径请替换为自己的路径。

```powershell
npm run import:obsidian -- "E:\Aurora-writing\notes\git-history.md" --dry-run
npm run import:obsidian -- "E:\Aurora-writing\notes\git-history.md" --draft
npm run notes -- drafts
npm run dev:drafts
```

在预览服务的地址后打开 `/notes/git-history`。确认内容后停止预览，运行 `npm run notes -- publish git-history`，再按下文检查和构建。撤回用 `npm run notes -- draft git-history`。这些操作改变本地发布状态，不会上传网站。

- 导入器保留原稿和原图，按内容去重，将新图片转换为 WebP 并改写引用。重复导入相同内容不产生副本，更新同一来源需显式加 `--update`。
- 文章页、首页、分类、路线、搜索和字体扫描共用发布规则。`draft: true` 只供草稿预览。首页与搜索推荐都使用 `featuredOrder`，无需维护第二份 ID 列表。
- 只有公开文章引用的导入图片才会生成到 `dist/`。草稿隔离针对网站产物，项目源码中的草稿和图片仍能被仓库读者看到。私人材料请保留在写作库中。

详见 [草稿与发布](./docs/OPERATIONS.md#草稿与发布) 和 [导入选项](./docs/OPERATIONS.md#一键导入)。

## 下一步

确定正式站点地址后再增加 RSS、站点地图与规范链接。

## 本地启动

本仓库已用 Node.js 24、npm 和 Python 3.13 验证。建议使用 Node.js 24，搜索脚本会直接导入 TypeScript 数据文件。在项目根目录打开 PowerShell。

```powershell
npm ci
npm run search:index
npm run dev
```

首次安装依赖时运行 `npm ci`。已有可用依赖时直接运行 `npm run dev`。打开终端打印的本地地址，编辑源码后查看效果。开发服务按请求生成搜索内容，修改笔记后刷新页面再搜索即可。

## 项目结构

| 位置 | 用途 |
| --- | --- |
| [src/content](./src/content/) · [字段定义](./src/content.config.ts) | 九大 Markdown 内容集合（`notes`、`devlogs`、`projects`、`cheatsheets`、`glossary`、`changelog`、`picks`、`opensource`、`pages`）及其 Zod 校验约束 |
| [src/data/site.ts](./src/data/site.ts) · [pick-art.ts](./src/data/pick-art.ts) | 分类、学习路线、项目、短记、推荐、个人资料与工具预览图 |
| [src/pages](./src/pages/) · [src/layouts](./src/layouts/) · [src/components](./src/components/) | 路由页面、全站与阅读布局、共用组件 |
| [src/styles](./src/styles/) · [DESIGN.md](./DESIGN.md) | 三层原生 CSS、主题、断点和设计规范 |
| [src/scripts](./src/scripts/) · [src/plugins](./src/plugins/) | 浏览器交互和构建时的 Markdown 处理 |
| `src/note-images/` | 首次导入图片时建立的 WebP 存储目录，文件名由内容哈希决定 |
| [public/assets](./public/assets/) | 可公开访问的配图、图标、二维码和本地字体 |
| [scripts](./scripts/) | 搜索索引、字体分片与发布前自动检查工具 |
| `dist/` | 静态构建结果。部署这个目录的内容，修改源码后重新生成。 |

页面使用 Astro 静态多页路由和按需加载的原生 TypeScript。站内链接通过 [withBase()](./src/utils/paths.ts) 适配部署前缀。正文图片在阅读布局中处理前缀。网站运行时不需要数据库、服务端渲染或外部字体服务。

## 本地字体构建

完整构建和字体核验需要 Python 3.10 及以上版本。首次使用时运行 `python -m pip install -r tools/requirements-fonts.txt`。可通过环境变量 `PYTHON` 指定解释器路径。

将 Noto Sans SC、Noto Serif SC 的 latin、chinese-simplified、extra 可变字库和 `SourceHanSansSC.woff2` 放在 `tools/font-sources/`。这个目录不纳入 Git，源文件名可查看 [分片清单](./public/assets/fonts/subsets/manifest.json) 中的 `source` 字段。

`npm run fonts` 扫描 `src/` 下的笔记、界面与脚本，沿用清单中的分片分配，并同步更新 CSS 与预加载链接。提交时请一并包含变动的分片、清单和生成区。仅在需要按全站字频重新分片时运行 `npm run fonts:rebalance`。两种模式都保留 MiSans 原件。

## 检查与发布

```powershell
npm run fonts
npm run check
npm run build
npm run preview
```

逐条运行，前一步成功后再继续。`npm run build` 会先检查源文件与站内关联，再重建搜索索引、只读核验字体并执行 Astro 构建，构建完成后自动核对输出页面、配图、CSS 本地资源、章节锚点、知识关联与搜索索引。`npm run preview` 用于预览已构建的 `dist/`。其余常用命令如下。

```powershell
# 只读复查源文件、关联、搜索索引与已构建产物
npm run audit

# 核验全站字符与字体分片完整性（只读）
npm run fonts:check

# 开发时单独刷新搜索
npm run search:index

# 运行导入、发布与自动检查回归测试
npm test

# 只调试 Astro 编译时使用，跳过字体核验（构建完成后仍会核对输出与索引）
npm run build:only
```

# Aurora · 生存与认知

Aurora 是一个用 Astro 构建的中文技术博客。它把 Java 后端、AI 应用、数据库与缓存、开发工具四类笔记，和实际项目中的工程问题放在一起。读者可以从一篇文章开始，也可以沿着学习路线或项目手记找到下一篇。

**写文章、放图片或改页面**，请打开 [操作手册](./docs/OPERATIONS.md)。第一次写作可以直接复制 [Obsidian 笔记模板](./docs/templates/aurora-note.md)。

## 站点里有什么

当前版本包含 22 篇笔记、4 条学习路线、2 篇项目手记、4 组开源仓库和 8 项工具推荐。静态构建共生成 42 页，包含 3 篇独立的工具指南和 404 页面。

| 入口 | 读者可以做什么 |
| --- | --- |
| 首页 `/` | 查找文章，继续上次阅读，在精选与最新之间切换，查看项目 |
| 技术笔记 `/notes`、学习路线 `/paths` | 按分类和阅读状态筛选，沿主线学习，展开选读 |
| 文章 `/notes/<id>` | 浏览章节目录，调整字号、宽度和纸色，复制代码，放大配图，生成分享卡 |
| 实战项目 `/projects` | 在知链睿答中切换面试追问，在 UniAuth 中比较角色权限，再查看开源仓库与开发短记 |
| 精选推荐 `/picks` | 按分类和年份找工具，打开官网或阅读站内指南 |
| 关于 `/about` | 查看作者、工具栈、联系方式、目前工作和年度目标 |

全站用 **Ctrl+K / ⌘K** 打开搜索。搜索覆盖笔记、项目、开源仓库、开发短记、推荐和目标。收藏、历史、进度和阅读偏好保存在当前浏览器中，换设备不会自动同步。

## 建议先做的三项改进

以下是开发计划，当前版本尚未提供这些功能。优先顺序按日常写作中出错的影响排列。

| 顺序 | 要解决的问题 | 做到什么程度就够用 |
| --- | --- | --- |
| 1. 草稿隔离与统一索引 | 目前没有草稿开关。文章路由能读子目录，搜索只读顶层。首页精选与搜索推荐也分两处维护。 | 让页面和搜索共用同一份已发布内容及精选顺序。加一篇草稿，确认页面、列表、搜索和公开资源都不泄露草稿内容。 |
| 2. 从 Obsidian 导入文章和图片 | 目前要手动复制文件、转 WebP、改路径。 | 选择一篇笔记，先预览将要导入的文件和链接，再转换图片、按内容复用相同文件、生成站内路径。保留原稿和原图，重跑不产生副本。 |
| 3. 发布前自动查错 | 改文件名、增删章节或移动图片，可能留下失效的地址。 | 构建时检查图片、文章 ID、路线、项目关联、章节锚点与搜索条目。发现问题时给出来源文件和失效目标，分别验证根路径与子路径。 |

**给读者的下一项功能**可以选 RSS 订阅。等正式站点地址确定，再一起配置站点地图和规范链接。现阶段优先让新文章能稳定发布、被搜到、点得开。

## 本地启动

本仓库已用 Node.js 24、npm 和 Python 3.13 验证。建议使用 Node.js 24，搜索脚本会直接导入 TypeScript 数据文件。在项目根目录打开 PowerShell。

```powershell
npm ci
npm run search:index
npm run dev
```

首次安装依赖时运行 `npm ci`。已有可用依赖时直接运行 `npm run dev`。打开终端打印的本地地址，编辑源码后查看效果。开发期间更新搜索内容还需运行 `npm run search:index` 并刷新页面。

## 项目结构

| 位置 | 用途 |
| --- | --- |
| [src/content/notes](./src/content/notes/) · [字段定义](./src/content.config.ts) | 公开 Markdown 笔记及其类型约束 |
| [src/data/site.ts](./src/data/site.ts) · [pick-art.ts](./src/data/pick-art.ts) | 分类、学习路线、项目、短记、推荐、个人资料与工具预览图 |
| [src/pages](./src/pages/) · [src/layouts](./src/layouts/) · [src/components](./src/components/) | 路由页面、全站与阅读布局、共用组件 |
| [src/styles](./src/styles/) · [DESIGN.md](./DESIGN.md) | 三层原生 CSS、主题、断点和设计规范 |
| [src/scripts](./src/scripts/) · [src/plugins](./src/plugins/) | 浏览器交互和构建时的 Markdown 处理 |
| [public/assets](./public/assets/) | 可公开访问的配图、图标、二维码和本地字体 |
| [scripts](./scripts/) | 搜索索引和字体分片构建工具 |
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

逐条运行，前一步成功后再继续。`npm run build` 会重建搜索索引、只读核验字体，再执行 Astro 构建。`npm run preview` 用于预览已构建的 `dist/`。其余常用命令如下。

```powershell
# 核验全站字符与字体分片完整性（只读）
npm run fonts:check

# 开发时单独刷新搜索
npm run search:index

# 只调试 Astro 编译时使用，跳过索引生成和字体核验
npm run build:only
```

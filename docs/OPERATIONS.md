# Aurora 写作与界面修改手册

想做什么，就从对应入口开始。下文的项目相对路径均以 `E:\AIAuroral-guide` 为起点。`E:\Aurora-writing` 是建议新建的 Obsidian 写作库示例，你可以换成自己的目录。

| 任务 | 入口 |
| --- | --- |
| 新写一篇能构建的文章 | [1 写第一篇笔记](#1-写第一篇笔记) · [2 识别开头的字段](#2-识别开头的字段) |
| 新建草稿、预览、发布或撤回 | [草稿与发布](#草稿与发布) · [一键导入](#一键导入) |
| 在 Obsidian 里写草稿、粘贴截图 | [3 设置 Obsidian](#3-设置-obsidian) |
| 决定图片存哪里、显示在哪里、怎样压缩和查重 | [4 管理文章图片](#4-管理文章图片) |
| 换首页文案、改作者资料、加短记或调布局 | [5 逐页找到修改位置](#5-逐页找到修改位置) · [6 常见改法](#6-常见改法) |
| 调整章节顺序、保留旧链接 | [固定章节链接](#固定章节链接) |
| 换设备、迁移收藏或找回进度 | [学习数据备份与恢复](#学习数据备份与恢复) |
| 预览、发布、云服务器上线或查错 | [7 发布前检查](#7-发布前检查) · [8 国内云服务器上线部署](#8-国内云服务器上线部署aauroralcn) · [9 常见问题](#9-常见问题) |

> **第一次使用**　把写作库里的 Markdown 拖到 [Windows 导入入口](../scripts/import-obsidian.cmd)，或直接看 [一键导入](#一键导入)。正式发布前可在本机 [预览草稿](#草稿与发布)。请只导入准备进入项目的笔记，草稿状态不会限制别人查看 Git 仓库里的源文件。

## 0 站点界面全景与系统架构

### 核心页面实拍

| 页面与特性 | 实拍预览 |
| --- | --- |
| **首页 `/`**<br/>东方纸感底色 + 极光星云 Canvas、全局快捷搜索（`Ctrl+K`）、钢笔版画四类书架、继续阅读与今日复习 | ![Aurora 首页浅色预览](./images/home-light.webp) |
| **三栏宽屏阅读器 `/notes/<id>`（亮色）**<br/>左栏同类目录、居中宽版正文（支持代码折叠/行号/高亮与 Mermaid 图表）、右栏细线目录树与章节搜索 | ![三栏宽屏阅读器亮色预览](./images/reader-light.webp) |
| **深色护眼模式与 Aa 阅读偏好**<br/>支持浅色 / 暖白 / 深色纸张、字号/行距/段距/宽距调节，宋体按需懒加载且无白屏闪烁 | ![三栏宽屏阅读器暗色预览](./images/reader-dark.webp) |
| **个人学习中心 `/study`**<br/>纯浏览器本地存储：365 天阅读足迹热力图、已读/续读/收藏/划线批注/待复习与 JSON 一键备份恢复 | ![个人学习中心预览](./images/study-center.webp) |
| **跨集合标签知识网 `/tags/<tag>`**<br/>同一知识点标签自动按「技术笔记 / 开发短记（TIL）/ 速查手册」分栏聚合，织成完整知识图谱 | ![跨集合标签聚合页预览](./images/tags-cross.webp) |
| **钢笔版画卡牌交互实验室 `/labs`**<br/>内置 RAG 文档切分重叠模拟器、Redis 延迟双删并发推演器与同步 vs SSE 首字延迟对比器 | ![交互实验室预览](./images/labs-cards.webp) |

### 全链路内容工程与构建架构

![Aurora 系统全链路架构图](./images/architecture-overview.svg)

## 1 写第一篇笔记

用 `git-history.md` 举例。直接写项目时，在 [src/content/notes/](../src/content/notes/) 新建这个文件。在 Obsidian 写作时，在写作库的 `notes/` 里完成后用导入器生成项目副本。

保存为 UTF-8 无 BOM，第一行就是 `---`。下面是一篇可以直接构建的示例，复制代码框里的全部内容即可。

````markdown
---
title: "Git 历史：如何找回上次修改的线索"
rawTitle: "查看 Git 提交历史"
shortTitle: "查看提交历史"
dir: "tools"
date: "2026-12-31"
minutes: 3
intro: "用两条命令找出最近的三次提交，并缩小到一个文件。"
draft: true
---

## 先看最近的提交 {#recent-commits}

在项目根目录打开终端，执行下面的命令。

```bash
git log -n 3 --oneline
```

## 再看某个文件 {#file-history}

### 只看首页 {#home-history}

```bash
git log -n 3 --oneline -- src/pages/index.astro
```

如果首页最近没有改动，两条命令显示的提交就可能不同。
````

1. 将标题、日期和摘要改成自己的内容。上例设置了 `draft: true`，普通首页和搜索暂时看不到它。
2. 在项目根目录执行 `npm run dev:drafts`。打开终端给出的本地地址，访问 `/notes/git-history`，检查文章顶部的「草稿预览」、目录和正文。
3. 停止预览，执行 `npm run notes -- publish git-history` 和 `npm run dev`。从 `/notes/category/tools` 进入文章，再按 Ctrl+K / ⌘K 搜索「查看提交历史」。

**文件名决定地址，`dir` 决定分类。** [内容集合](../src/content.config.ts) 与 [搜索索引](../scripts/lib/search.mjs) 递归读取 `src/content/notes/` 下的 `.md` 文件。文件名使用小写英文、数字和短横线，全站唯一。`tools/git-history.md` 和 `git-history.md` 都对应 `/notes/git-history`，不能同时存在。不要使用保留 ID `category`。移动文件到其他子目录可保留原地址，改名会改变收藏与进度使用的 ID。

### 草稿与发布

| 操作 | 在项目根目录执行 |
| --- | --- |
| 列出全部文章及状态 | `npm run notes -- list` |
| 只看草稿 | `npm run notes -- drafts` |
| 本机预览，终端打印草稿地址 | `npm run dev:drafts` |
| 将项目副本设为公开 | `npm run notes -- publish git-history` |
| 将项目副本转回草稿 | `npm run notes -- draft git-history` |

普通开发服务和静态构建不提供草稿页面。草稿预览仅绑定本机回环地址，可通过文章直达链接查看，首页、路线、相关推荐和搜索仍只列出公开文章。草稿可暂缺部分字段，发布时必须满足下一节的字段要求。

发布与撤回命令会更新项目笔记的 `draft` 和本地搜索索引。原始 Obsidian 文件不会改变。**线上生效需要重新构建，并让新产物替换旧站点**。只追加文件的部署方式会遗留已撤回的 HTML 和图片。公开过的内容还可能存在于缓存和 Git 历史里。

## 2 识别开头的字段

两道 `---` 中间的内容叫 **YAML frontmatter**，在 Obsidian 里叫「属性」。`title` 等是属性名，`#`、`##` 是正文标题标记。博客同时支持按 `dir` 分类、按 `series`/`seriesOrder` 组织专题，以及按 `tags` 跨集合聚合技术笔记、开发短记与速查手册（自动生成 `/tags/<tag>` 页面）。

### 必填字段

| 字段 | 写法示例 | 决定什么 |
| --- | --- | --- |
| `title` | `"Git 历史：查看上次修改"` | 列表和阅读页标题。中文全角冒号通常会把后半句排成副标题。 |
| `rawTitle` | `"查看 Git 提交历史"` | 原题及搜索匹配。没有旧题时可与 `title` 相同。 |
| `shortTitle` | `"查看提交历史"` | 阅读器左侧、学习路线和部分续读入口里的短名称。 |
| `dir` | `"tools"` | 只能填 `java`、`ai`、`database`、`tools`，分别对应 Java 后端、AI 应用、数据库与缓存、开发工具。 |
| `date` | `"2026-12-31"` | 发布日期和最新排序。使用双引号及补零的年月日。未来日期不会自动延迟发布。 |
| `minutes` | `3` | 预计阅读分钟数（正整数，不带引号或单位）。用 `import:obsidian` 导入未填该字段时会自动按「中文字数 + 英文词数 + 代码块行数」估算，亦可用 `--recalc-minutes` 重算；`npm run audit -- --source` 会自动核对正文体量偏差。 |
| `intro` | `"介绍这篇笔记解决的问题。"` | 页面描述、搜索摘要和分享卡备用文案。只写一行。 |

### 可选字段

| 字段 | 默认或示例 | 作用 |
| --- | --- | --- |
| `author` | 默认 `"Aurora"` | 署名和搜索作者。 |
| `license` | 默认 `false` | 设为 `true` 会在文末显示 `CC BY-NC-SA 4.0`。按文章实际授权填写。 |
| `updated` | `"2026-12-20"` | 最近修订日期，格式与 `date` 一致，不能早于首发。填写后作者栏会同时显示两个日期，列表仍按首发日期排序。 |
| `env` | `"Java 21 · Spring AI 1.0"` | 显示在作者栏。填入本篇实际使用的工具或框架版本，留空时省略整个字段。 |
| `draft` | 项目原生笔记省略时默认 `false` | 设为 `true` 隐藏。首次导入无状态的外部原稿默认是草稿。请使用布尔值。 |
| `featuredOrder` | 例如 `2` | 首页及空搜索推荐共用的顺序。正整数越小越靠前，同号按日期倒序、再按 ID 排。普通文章省略。 |
| `featuredTitle` | `"哪次提交改了首页？"` | 首页精选卡片短标题，省略时回退到 `title`。 |
| `featuredIntro` | `"从文件路径缩小排查范围。"` | 首页精选描述，也会用作分享卡默认文案。 |
| `tags` | `["Redis", "缓存一致性"]` | 知识点标签数组，用于 `/tags`、`/tags/<标签>` 索引、文章顶部标签与全文搜索。 |
| `series` | `"mysql-and-redis"` | 所属专题 ID，需在 [site.ts](../src/data/site.ts) 的 `SERIES` 中定义，用于 `/series/<id>` 与文末专题关联。 |
| `seriesOrder` | `3` | 专题内序号（正整数），须与 `series` 同时填写且同一专题内不重复。 |
| `difficulty` | `"beginner"` / `"intermediate"` / `"advanced"` | 难度分级，分别显示为「入门」「进阶」「深入」。 |

**书写规则**　每个字段独占一行，键名后用半角冒号和空格。文本使用英文双引号，数字和布尔值不加引号。推荐在文本中使用中文引号「」。页面和搜索都按 YAML 解析。可以用单引号和折叠多行摘要，字符串字段不要写成列表。可对照 [普通笔记 git.md](../src/content/notes/git.md) 和 [精选笔记 rag-basics.md](../src/content/notes/rag-basics.md)。

### 正文如何变成阅读器

- 页面已生成一级标题，正文直接从 `## 章节名` 开始。`### 小节名` 用于章节内导航。标题顶格写，井号后留空格，尽量用纯文字。
- 建议在二级和三级标题末尾写固定 ID，详见[固定章节链接](#固定章节链接)。需要导言时明确写 `## 导读 {#intro}`。若首个二级标题前有正文或图片，会自动生成「导读」。
- 代码用三个反引号包围，首行注明 `java`、`bash`、`sql`、`json` 或 `typescript` 等语言。表格按标准 Markdown 写，阅读器会加横向滚动容器。正文图片单独成段，前后各留一空行。
- 在代码围栏首行写 `java title="Main.java" {2,4-6}` 可显示文件名并强调指定行。超过 28 行的代码默认折叠，复制仍取全文。关闭 JavaScript 时展示完整代码。按 Ctrl+P / ⌘P 打印或另存 PDF 会隐藏操作栏和两侧目录，自动展开长代码并换行。
- 提示框首行写 `> [!TIP]`，下一行写 `> 你的提示内容`。同样支持 `NOTE`、`IMPORTANT`、`WARNING` 和 `CAUTION`。静态结构由 [阅读器构建插件](../src/plugins/reader-blocks.mjs) 生成。
- 同篇链接可用 `[再看某个文件](#file-history)`。跨篇可用 `[读 Git 入门](/notes/git#version-control)`。阅读布局会给站内根路径和正文图片补部署前缀，未发布文章的链接保留文字、隐藏跳转。`.astro` 文件中的站内链接统一使用 `withBase()`。

### 固定章节链接

```md
## 什么是缓存穿透？ {#cache-penetration}

### 怎样验证？ {#verify-cache}

[回到缓存穿透](#cache-penetration)
```

- 在标题末尾留一个空格，再写 `{#英文标识}`。用小写英文字母开头，之后可用小写字母、数字和分隔单词的短横线。同一篇的二级、三级标题共用一组 ID。`partN`、`partN-M` 和页面元素保留名不可用。标记不显示在标题、目录或搜索正文里。
- **改名、插入或移动章节时，原 ID 跟着原文走。** 新章节选新 ID。未标记的标题仍可阅读，但自动编号会随顺序变化。目录、搜索、复制章节链接和续读都会使用固定 ID。
- 例如 `/notes/redis-core#part20` 和 `/notes/redis-core#cache-penetration` 都能打开「什么是缓存穿透？」。旧的三级链接 `/notes/git#part0-0` 对应 `#definition`。已有收藏仍按文章 ID 保存。旧阅读记录保留原百分比，遇到移位的章节先定位到原章开头，继续阅读后再保存章内位置。
- [旧链接对照表](../src/data/legacy-anchors.json)记录迁移时的顺序。每篇的第 N 行首项对应 `#partN`，其余各项按从 0 开始的序号 M 对应 `#partN-M`，N 也从 0 开始。日常写作无需修改该表，切勿随正文重排。合并旧章节时可把原 ID 留在对应的小节。`rag-basics` 的插图和旁注跟随 `rag` 和 `document-splitting`。
- 调整后执行 `npm run audit`。发布前执行 `npm run build` 检查页面、目录和搜索索引，再分别打开旧链接和新链接确认位置。

### 文章双向链接与知识关联

阅读页正文结束后会在构建期自动生成知识关联区，不额外发网络请求，也无需另建手工清单。规则集中在 [knowledge-graph.ts](../src/utils/knowledge-graph.ts)：

- **跨篇引用（引用了本文的笔记）**：在公开笔记 A 的正文中使用标准 Markdown 链接（`[说明](/notes/b)`、`[说明](/notes/b#chapter-id)` 或引用式链接 `[说明][b]`）指向公开笔记 B 时，B 文末会自动列出 A。代码块、行内代码、图片、外链、未使用的引用定义和同篇自引用不计入；多处指向同一篇（含不同查询串、末尾斜杠或新旧锚点）只显示一条。若其中任一篇为草稿，双向均隐藏，不会泄漏草稿信息。
- **已有数据关联**：自动从 [site.ts](../src/data/site.ts) 汇总当前笔记所属的 `TRACKS`（先过滤未公开文章再计算主线位置 `第 X / N 篇`，选读单列，跳转 `/paths#<track.id>` 并自动展开）、`PROJECTS`（复用项目手记入口，支持多项目且按项目 ID 去重）、`PICKS_DATA`（仅展示配置了独立 `guide` 的工具，避免 `shareHref` 自循环）、`DEVLOGS`（指向本文的多条短记分别保留，使用基于日期和标题的稳定锚点直达 `/devlog#<id>`，若被筛选隐藏会自动切回「全部」）和 `SOURCE_NOTES`（复用仓库外链）。
- **空状态**：无内容的分组自动隐藏；若一篇笔记没有任何公开关联，不渲染关联区容器、标题或多余分隔线。关联区不参与正文目录、阅读进度、搜索正文和打印输出。

## 3 设置 Obsidian

推荐将**私人写作库与公开工程分开**。这样粘贴的原始截图、未写完的笔记和 Obsidian 配置不会意外进入构建。导入由你主动触发，写作库中的后续修改不会自动覆盖项目副本。

```text
E:\Aurora-writing\                       Obsidian 打开这一层
├── notes\git-history.md                 可编辑原稿
├── templates\aurora-note.md             文章模板
└── assets\
    ├── inbox\git-log.png                粘贴后重命名的原始截图
    └── articles\git-history\git-log.webp  准备发布的图片

E:\AIAuroral-guide\                      在这里运行 npm 命令
├── src\content\notes\git-history.md      发布副本
└── src\note-images\<哈希>.webp          自动生成的图片
```

### 初次配置

1. 在 Obsidian 选择「打开本地仓库文件夹」或「Open folder as vault」，打开写作库。已有个人库时也可以在库内使用以下目录。参见 [Obsidian 仓库说明](https://obsidian.md/help/vault)。
2. 创建 `notes`、`templates`、`assets/inbox` 和 `assets/articles`，把仓库中的 [aurora-note.md](./templates/aurora-note.md) 复制进写作库的 `templates`。
3. 按下表调整设置。选项译名因版本可能略有不同，可对照 [文件与链接设置](https://obsidian.md/help/settings)、[附件](https://obsidian.md/help/attachments) 和 [Markdown 链接](https://obsidian.md/help/links)。

| 在设置中打开 | 选项 | 建议值 |
| --- | --- | --- |
| 文件与链接 | 新建笔记的默认位置 | 指定文件夹 `notes` |
| 文件与链接 | 新附件的默认位置 | 指定文件夹 `assets/inbox`。填写相对库根的目录，不填盘符。 |
| 文件与链接 | 新链接格式 | 相对文件的路径（Relative path to file） |
| 文件与链接 | 使用 Wiki 链接 | 建议关闭，插入标准 Markdown。导入器也支持 `![[...]]` |
| 文件与链接 | 自动更新内部链接 | 开启，在 Obsidian 内重命名或移动图片后检查链接 |
| 编辑器 | 文档中的属性 | 源码（Source），便于核对双引号和字段类型 |
| 核心插件 | 模板（Templates） | 启用，在插件设置里把模板文件夹设为 `templates` |

### 日常写作

在 `notes` 新建空白笔记并先改好文件名。光标放在第一行，用 Ctrl+P / ⌘P 打开命令面板，执行「模板：插入模板」，选择 `aurora-note`。模板中的 `{{title}}` 会取当前笔记名，`{{date:YYYY-MM-DD}}` 会填当天日期。把三个标题字段改成读者看到的中文，检查分类和分钟数。详细规则见 [Obsidian 模板](https://obsidian.md/help/Plugins/Templates) 和 [属性](https://obsidian.md/help/properties)。

旧站点手工维护的博客文章也可反向取回写作库。把 Markdown 复制到 `notes/`，把所引用的 `public/assets/articles/` 子目录按原结构复制到库的 `assets/articles/`，再把原稿图片路径开头的 `/assets/articles/` 改为 `../assets/articles/`。保留原大小写，尤其是已有的 `Tools` 等目录。

### 一键导入

**Windows 拖放**　把单个 `.md` 文件拖到项目的 `scripts\import-obsidian.cmd`。它以草稿方式导入，窗口会显示文章 ID、输出地址和图片处理结果。已有副本内容不同会停下，更新时请用命令行核对。

**命令行**　在项目根目录执行。第一条只读预览，第二条执行导入。`--vault` 可省略，程序会向上查找含 `.obsidian` 的库根。找不到时，如果文件在 `notes` 目录下，就以其上层为库根，否则以文件所在目录为库根。附件在别处时请显式指定。

```powershell
npm run import:obsidian -- "E:\Aurora-writing\notes\git-history.md" --dry-run
npm run import:obsidian -- "E:\Aurora-writing\notes\git-history.md" --draft
```

| 选项 | 用法 |
| --- | --- |
| `--dry-run` | 校验并在内存中试转换，显示计划中的新文件、复用结果和体积，不写文章或图片。 |
| `--vault "E:\Aurora-writing"` | 显式指定写作库边界。禁止读取库外附件。 |
| `--id git-history` | 自定义文章 ID。默认依次使用原稿的 `slug` 和文件名。中文文件名默认生成稳定的 `note-…` 短 ID，第一次导入时可指定更好记的名称。 |
| `--dir tools` | 指定分类，优先于原稿。两边都未填写时使用 `tools`。 |
| `--draft` / `--publish` | 强制指定项目副本状态，二选一。首次无参数时尊重原稿的 `draft`，原稿未指定则默认为草稿。 |
| `--update` | 用同一来源更新已有项目副本。省略状态选项时保留项目当前的发布状态。 |
| `--recalc-minutes` | 忽略原文手填的 `minutes`，按正文中文字符数 + 英文词数 + 代码块非空行数重新估算阅读时长。 |
| `--width 1600` / `--quality 82` | 设置图片最大宽度和有损质量，默认值分别为 1600 和 82。小图不放大。 |
| `--lossless` | 使用无损 WebP 编码，仍受最大宽度控制。需要完整像素时同时指定足够大的 `--width`。 |

原稿可以没有 YAML。导入器从正文一级标题或文件名取标题，使用首段生成摘要，补齐短标题、原题、日期、阅读时间等字段。正文开头的一级标题会移除以免重复。自定义属性保留在原稿，项目副本只写本站字段和用于识别相对源路径的 `obsidianSource` 指纹。

**更新已导入的文章**　继续在 Obsidian 中修改原稿。先用同样的路径和参数加 `--dry-run`，看到需要更新后改用 `--update`。若首次用过 `--id`、`--dir` 或图片参数，更新时沿用。相同内容不会重复写入。导入器不覆盖其他来源或手写文章，也不会自动合并你在项目副本中改过的正文。移动原稿后若指纹不匹配，先核对原位置与目标 ID。

```powershell
npm run import:obsidian -- "E:\Aurora-writing\notes\git-history.md" --update
npm run notes -- drafts
npm run notes -- publish git-history
```

**链接转换**　支持 `![[图 1.png]]`、`![[截图.png|600]]`、`![说明](../assets/inbox/图%201.png)`、Markdown 引用式图片和带标题的图片。Wiki 宽度提示由站点响应式布局接管。`[[git|Git 入门]]`、`[Git](git.md)` 会转成站内文章路径，标题定位支持二级和三级标题。导入时，`[[#只看首页|跳转]]`、`[[#只看首页 {#home-history}|跳转]]` 和 `[跳转](#home-history)` 都可以指向同一个小节。标题重名时直接写固定 ID。目标笔记需能在项目或库中找到，跨篇链接不会代替你导入另一篇笔记。外部 HTTP(S) 图片保留原链接，不下载。代码块和行内代码里的示例不转换。

## 4 管理文章图片

### 自动导入的图片

直接把图粘贴进 Obsidian，检查画面里没有令牌、账号和私人信息，然后导入笔记。无须手动转格式或改变原稿路径。比如两处都用到了 `图 1.png`，生成结果如下。

| 位置 | 导入后的内容 |
| --- | --- |
| 写作库 | `assets/inbox/图 1.png` 和原 Markdown 保持原样 |
| 项目图片库 | `src/note-images/<内容哈希>.webp`，同一成品只存一次 |
| 项目 Markdown | `![说明](</assets/articles/obsidian/<内容哈希>.webp> "短标题")`，实际文件名为 64 位十六进制字符加扩展名 |
| 发布结果 | `dist/assets/articles/obsidian/<内容哈希>.webp`，只输出被已发布文章引用的图片 |

导入器处理静态 PNG、JPEG、WebP、AVIF 和 GIF，按图片方向纠正后等比缩小。尺寸合适且没有待清除元数据的小型 WebP 会尽量复用原字节。动图和 HTML 图片请先改为静态图及 Markdown 图片。遇到缺图、损坏文件、无法确定的同名附件或越界路径时，会中止写入并给出原因。

同一篇内按源文件内容避免重复转换，跨文章按成品 WebP 的 SHA-256 复用。不同尺寸、质量或裁剪可能生成不同文件。同一张图仍有其他公开文章使用时，撤回其中一篇不会让图片失效。撤回最后一篇引用它的文章后，新构建不再输出这张图。项目图片库保留文件，重新发布可继续使用。

> **隐私边界**　导入器不会把草稿图写入 `public/`。对旧版 `public/assets/articles/` 下的图片，普通构建也会排除仅由草稿 Markdown 引用的副本，保留源文件。未被任何文章引用的旧文件仍可能公开。不要把私人原图放入 `public/` 或提交到公开仓库。

### 手动维护旧文章的图片

已经使用自动导入的文章可以跳过下面的手工步骤。

#### 同一张图的三种路径

以 `git-history.md` 中的终端截图为例。每篇文章使用自己的图片目录，文件名采用简短的英文小写和短横线，便于移动、查重和在不同系统上部署。已有中文文件名可以保留。

| 用在哪 | 路径 |
| --- | --- |
| 写作库 `notes/git-history.md` 中的路径 | `../assets/articles/git-history/git-log.webp` |
| 项目中实际存放的文件 | `public/assets/articles/git-history/git-log.webp` |
| 项目发布副本 Markdown 中的路径 | `/assets/articles/git-history/git-log.webp` |

`public` 是站点公开文件的根。正文 URL 使用正斜杠，省去 `public`、Windows 盘符和部署前缀。即使将网站部署在 `/aurora/`，正文图片也仍写 `/assets/...`，[阅读布局](../src/layouts/PostLayout.astro) 会补前缀。

#### 从粘贴到发布

1. 在 Obsidian 中把光标放在对应段落下方的空行，粘贴截图。检查文件是否落在 `assets/inbox/`，将截图重命名为 `git-log.png`。先裁掉多余边缘，并遮住令牌、账号、邮箱等不应公开的信息。
2. 生成 `assets/articles/git-history/git-log.webp`。可以用本地图片工具「导出为 WebP」，也可以用下一节的命令。保留原始 PNG。
3. 把原稿里指向 `inbox` 的临时引用换成 WebP，确认 Obsidian 预览可见。导出为新文件不会自动把旧 PNG 链接换成 WebP。
4. 将成品图按相同子目录复制进项目的 `public/assets/articles/`。把定稿复制到 `src/content/notes/git-history.md`，仅在发布副本中把图片前缀 `../assets/articles/` 换成 `/assets/articles/`。复查每个替换，避免动到代码示例。
5. 在开发站单独打开 `/assets/articles/git-history/git-log.webp`，再进正文点开大图。确认配图数量、放大、标题、前后切换和深色下的可读性。

**图片出现在 Markdown 写入的位置，并按全站规范统一水平居中展示**（无论技术笔记、项目手记、开发短记还是速查手册，小图不放大且居中，宽图等比收缩居中）。想把图放在第一段上面，就在第一个 `##` 下、正文前插入。想放在某个步骤后，就紧跟该步骤，前后留空行。当前没有自动封面、首图置顶或 `cover` 字段。

```markdown
## 先看最近的提交 {#recent-commits}

运行命令后，先对照最上面的三行。

![终端列出了最近三次提交的短哈希和说明](</assets/articles/git-history/git-log.webp> "最近三次提交")

接下来缩小到一个文件。
```

方括号里写清图片说明了什么，双引号内的短标题用于看图器。要让图注始终可见，在图片下方另起一段写说明。`![[git-log.png]]`、`file:///E:/...`、`/public/assets/...` 均不适合作为发布稿图片地址。可对照仓库里已有的 [Git 图文笔记](../src/content/notes/git.md)。

#### 图片优化与查重

[Astro 的 public 图片规则](https://docs.astro.build/en/guides/images/) 是原样复制。本站的 [Markdown 插件](../src/plugins/rehype-aurora-article.mjs) 通过 Sharp 为可识别的本地 WebP、PNG、JPEG、SVG 等图片读取宽高，并设置懒加载、异步解码。构建只读取尺寸，手动放入 `public` 的原图需要自行压缩。单独成段的图片可直接点击放大，行内图与链接图片保留原排版。

以下是建议起点，可按放大后的文字清晰度调整。当前 29 张文章配图共约 2.8 MiB，最大的约 196 KiB。优先处理新增大图，现有图片可以保留。

| 图片内容 | 处理建议 | 验收方式 |
| --- | --- | --- |
| 界面、代码、流程图 | 先裁剪，宽度可从 1600 px 试起。小字和细线优先试无损 WebP。 | 放大后检查中文笔画、数字和箭头。可复制的代码优先用代码块。 |
| 照片、大幅插图 | 可从宽 1600 px、WebP 质量 82 开始，不放大小图。 | 先争取每张约 100–300 KiB。模糊时提高质量，长图按步骤拆开。 |
| 二维码、图标 | 二维码优先保留清晰边界和四周留白。分类及项目图标沿用 SVG。 | 二维码替换后实际扫码，图标在深浅模式分别检查。 |

**可选的本地转换命令**　当前工程安装的依赖中可使用 `sharp`。在项目根目录先运行 `node -p "require('sharp').versions.sharp"`。若本机没有这个模块，使用上面的手动导出方法即可。下面的 PowerShell 例子处理单张静态图，输出到写作库，目标已存在时停止，避免覆盖。运行前修改第一行的库路径和具体文件名。

```powershell
$vault = 'E:\Aurora-writing'
$sourceImage = Join-Path $vault 'assets\inbox\git-log.png'
$targetImage = Join-Path $vault 'assets\articles\git-history\git-log.webp'

@'
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const [src, dest] = process.argv.slice(2);

async function convert() {
  const { data, info } = await sharp(src)
    .autoOrient()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ lossless: true })
    .toBuffer({ resolveWithObject: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data, { flag: 'wx' });
  console.log(info.width, info.height, Math.round(data.length / 1024), 'KiB', dest);
}
convert().catch(error => { console.error(error.message); process.exitCode = 1; });
'@ | node - $sourceImage $targetImage
```

照片可把 `.webp({ lossless: true })` 改为 `.webp({ quality: 82 })`。无损编码仍可能经过前一步缩放，需要原始像素尺寸时去掉 `.resize(...)`。详见 [Sharp 缩放](https://sharp.pixelplumbing.com/api-resize/) 和 [WebP 参数](https://sharp.pixelplumbing.com/api-output/#webp)。

**只读查重**　以下命令在项目根目录执行，按文件字节内容分组，仅列出重复路径。对原图查重时，将第一行的目录换成写作库内的 `assets\inbox`。

```powershell
Get-ChildItem -LiteralPath .\public\assets\articles -File -Recurse |
  Get-FileHash -Algorithm SHA256 |
  Group-Object Hash |
  Where-Object Count -gt 1 |
  ForEach-Object { $_.Group | Select-Object Hash, Path }
```

没有输出表示未发现字节完全相同的文件。裁剪、缩放或重新编码过的相似图片可能查不出来。相同图片跨文章复用时，可以让多篇 Markdown 指向同一个现有 URL。改名或移动前先全局搜索旧文件名，逐处修改引用并检查旧链接，不要根据查重结果直接批量删除。

## 5 逐页找到修改位置

先运行 `npm run dev`。在编辑器中用 Ctrl+Shift+F 搜索页面上看得见的一小段文字。**文案和列表**先看 [site.ts](../src/data/site.ts) 或 Markdown，**排列和按钮位置**看 `.astro`，**颜色和间距**看 `.css`，**点击后的行为**看 `<script>` 或 `src/scripts/`。

### 全站共用部分

| 修改目标 | 先打开 | 需要同步检查 |
| --- | --- | --- |
| 网页标题、默认描述、站点图标 | [BaseLayout.astro](../src/layouts/BaseLayout.astro) | 页面传入的 `title`、`description` 优先。图标在 `public/assets/mark.svg`。 |
| 站名、顶部导航、GitHub | [Header.astro](../src/components/Header.astro) | 桌面导航看 `sections`，手机菜单还要改 [finder.ts](../src/scripts/finder.ts) 的 `openMenuModal` 和 `GITHUB_URL`。 |
| 页脚版权、备案号 HTML、底部按钮 | [Footer.astro](../src/components/Footer.astro) · [footer-filing.html](../src/data/footer-filing.html) | 页脚中部由独立的 `src/data/footer-filing.html` 注入（支持 ICP 备案号、公安联网备案号等自定义 HTML），填写后全站每页底部统一显示；留空或仅注释时自动隐藏。 |
| 二级导航 | [NotebookHead.astro](../src/components/NotebookHead.astro) · [SectionHead.astro](../src/components/SectionHead.astro) | 前者管全部文章、学习路线、技术专题、速查手册与技术词典，后者管项目手记/开源/短记/交互实验及关于/目前工作/年度目标/更新记录。 |
| 搜索入口、收藏、历史 | [SearchBar.astro](../src/components/SearchBar.astro) · [finder.ts](../src/scripts/finder.ts) | 索引由 [build-search-index.mjs](../scripts/build-search-index.mjs) 生成。快捷键提示和全局主题在 [theme.ts](../src/scripts/theme.ts)。 |
| 文章列表行、收藏反馈 | [NoteRow.astro](../src/components/NoteRow.astro) · [storage.ts](../src/scripts/storage.ts) | 改动会影响首页、笔记列表、项目及指南中的相关笔记。 |
| 功能图标、分类图和项目图 | [icons.ts](../src/utils/icons.ts) · [图标目录](../public/assets/icons/) | `ic()` 画功能图标，`objectArt(id)` 读取同名 SVG。新增主题插图必须遵循 [DESIGN.md 的钢笔版画插图规范](../DESIGN.md#特色钢笔版画插图规范object-art)（`128×128` 四色排线 SVG）。 |

### 26 类页面

下表中的站点全局配置在 [src/data/site.ts](../src/data/site.ts)，全部内容集合分布在 `src/content/{notes,devlogs,projects,cheatsheets,glossary,changelog,picks,opensource,pages}/`（共 9 个独立 Markdown 内容集合，均可直接在 Obsidian 编写后一键导入）。文件名中的方括号表示动态路由参数，只改对应模板即可影响同类页面。

| 页面与地址 | 页面源码 | 内容和操作入口 |
| --- | --- | --- |
| 首页 `/` | [index.astro](../src/pages/index.astro) | `.hero-copy` 改标题与自述，`.hero-links` 改主次按钮，`.reading-pick` 改选读/继续阅读，`#today-review` 展示今日复习并与本地待复习同步。星云看 [nebula.ts](../src/scripts/nebula.ts)。 |
| 全部笔记 `/notes` | [notes/index.astro](../src/pages/notes/index.astro) | 搜索、分类、续读和筛选共用 [NotesCatalog.astro](../src/components/NotesCatalog.astro)。 |
| 分类 `/notes/category/<dir>` | [分类模板](../src/pages/notes/category/%5Bdir%5D.astro) | `SHELVES` 决定路径和分类名，笔记的 `dir` 决定归属。 |
| 学习路线 `/paths` | [paths.astro](../src/pages/paths.astro) | `TRACKS` 的 `goal`、`desc` 改文案，`ids` 改主线，`optional` 改选读。 |
| 专题系列 `/series` | [series/index.astro](../src/pages/series/index.astro) | `SERIES` 定义专题名称与简介，由笔记 `series` 和 `seriesOrder` 自动聚合。 |
| 专题详情 `/series/<id>` | [专题模板](../src/pages/series/%5Bid%5D.astro) | 按 `seriesOrder` 顺序展示专题文章、难度与本机已读进度。 |
| 标签索引 `/tags` | [tags/index.astro](../src/pages/tags/index.astro) | 自动跨集合汇总全部公开技术笔记、开发短记与速查手册的 `tags` 并按总条目数排序。 |
| 标签聚合 `/tags/<tag>` | [标签模板](../src/pages/tags/%5Btag%5D.astro) | 按「技术笔记 / 开发短记（TIL）/ 速查手册」分栏展示同一标签下的全部公开内容。 |
| 我的学习 `/study` | [study.astro](../src/pages/study.astro) · [study.ts](../src/scripts/study.ts) | 集中管理近 365 天阅读足迹、继续阅读、路线完成度、文章与章节收藏、划线批注、待复习及本地 JSON 导入导出。 |
| 阅读页 `/notes/<id>` | [文章模板](../src/pages/notes/%5Bid%5D.astro) · [PostLayout.astro](../src/layouts/PostLayout.astro) | 正文改对应 Markdown。目录、作者栏、Aa 按钮、知识关联与文末「提交纠错 / 联系作者」改布局。交互看 [reader.ts](../src/scripts/reader.ts)、[reader-study.ts](../src/scripts/reader-study.ts)，金句卡看 [share-card.ts](../src/scripts/share-card.ts)。 |
| 速查手册 `/cheatsheets` | [cheatsheets/index.astro](../src/pages/cheatsheets/index.astro) | 汇总 `src/content/cheatsheets/*.md` 速查手册，按分类与标签组织。 |
| 速查手册详情 `/cheatsheets/<id>` | [速查手册模板](../src/pages/cheatsheets/%5Bid%5D.astro) | 渲染速查手册正文与关联技术笔记，支持全文搜索直达。 |
| 技术词典 `/glossary` | [glossary.astro](../src/pages/glossary.astro) | 读取 `src/content/glossary/*.md`，支持按领域筛选、实时过滤与全文搜索直达 `/glossary#<id>`。 |
| 项目手记 `/projects` | [projects/index.astro](../src/pages/projects/index.astro) | 读取 `src/content/projects/*.md` 调整项目卡片（含知链睿答、UniAuth 与本站 Aurora 开发手记），有同名 `public/assets/icons/<id>.svg` 时自动展示钢笔版画图标。 |
| 项目详情 `/projects/<id>` | [项目模板](../src/pages/projects/%5Bid%5D.astro) | 读取 `src/content/projects/<id>.md`。`demo` 为 `interview` 或 `auth` 时展示内置交互演示，其余项目（如 `/projects/aurora`）直接渲染带窗口式代码块与居中配图的 Markdown 正文。 |
| 开源项目 `/opensource` | [opensource.astro](../src/pages/opensource.astro) | 读取 `src/content/opensource/*.md`，每篇维护仓库名、显示名、简介与关联笔记 ID。 |
| 开发短记 `/devlog` | [devlog.astro](../src/pages/devlog.astro) | 读取 `src/content/devlogs/*.md`，按日期倒序展示，`tag` 自动生成筛选项，保留稳定 `#log-...` 锚点。 |
| 短记详情 `/devlog/<id>` | [短记模板](../src/pages/devlog/%5Bid%5D.astro) | 展示单条 TIL 每日技术记录的完整 Markdown 正文与关联笔记。 |
| 交互实验 `/labs` | [labs.astro](../src/pages/labs.astro) · [labs.ts](../src/scripts/labs.ts) | 内置 RAG 文档切分重叠模拟器、Redis 延迟双删并发时序推演器与 SSE 流式延迟对比器。 |
| 精选推荐 `/picks` | [picks/index.astro](../src/pages/picks/index.astro) | 读取 `src/content/picks/*.md`，按分类与年份筛选。图标与窗口预览在 [pick-art.ts](../src/data/pick-art.ts)。 |
| 使用分享 `/picks/<id>` | [指南模板](../src/pages/picks/%5Bid%5D.astro) | 带 `guide` 或 `hasGuide: true` 的 Markdown 条目自动生成指南页，支持结构化步骤或直接渲染 Markdown 正文。 |
| 关于 `/about` | [about.astro](../src/pages/about.astro) | 读取 `src/content/pages/about.md`（正文即个人自述书信，frontmatter 维护引言与工具栈）；`PROFILE` 管邮箱、GitHub 与微信二维码。 |
| 目前工作 `/now` | [now.astro](../src/pages/now.astro) | 读取 `src/content/pages/now.md` 的 `updated`、`status`、`focus`、`reading`。 |
| 年度目标 `/goals` | [goals.astro](../src/pages/goals.astro) | 读取 `src/content/pages/goals.md` 的 `year`、`updated`、`motto`、`items`（状态支持「进行中」「计划中」「已完成」）。 |
| 更新记录 `/changelog` | [changelog.astro](../src/pages/changelog.astro) | 读取 `src/content/changelog/*.md`，按版本号与日期倒序展示，支持 `highlights` 或 Markdown 列表正文。 |
| 缺失页 `/404.html` | [404.astro](../src/pages/404.astro) | 修改提示和返回链接，部署时由静态服务器配置未命中页面。 |

## 6 常见改法

### 修改首页第一屏和精选文章

在 [首页](../src/pages/index.astro) 搜索「生存与认知」，改 `<h1>` 和下方的 `<p>`。如需同步浏览器标签页，改同文件的 `<BaseLayout title=...>`。站点名称还出现在顶部、页脚和分享卡里。首页「选读」可能被本机的继续阅读替代，要看新访客效果可用隐私窗口。

下面以已发布的 `git-history.md` 为例，将它调到首页精选第一位，并保留五篇推荐。

在新文章顶部第二道 `---` 之前插入下面三行。给其余四篇精选文章设置 `2` 到 `5` 的编号，从移出推荐的文章中删除 `featuredOrder`。如果是从 Obsidian 导入的文章，请修改原稿再用 `--update` 更新。

```yaml
featuredOrder: 1
featuredTitle: "哪次提交改了首页？"
featuredIntro: "从三条提交记录开始，按文件路径定位一次修改。"
```

刷新首页，对照「精选」和空搜索框里的推荐结果。它们共用 [同一份排序规则](../src/utils/note-index.ts)，无需另改 ID 列表。首页最新仍按日期倒序取五篇。

### 加一篇短记、速查手册、词典、更新记录、推荐、开源或改单页

全站 9 类内容（`notes`、`devlogs`、`projects`、`cheatsheets`、`glossary`、`changelog`、`picks`、`opensource`、`pages`）均已迁移为独立 Markdown 内容集合，均可直接复制 [模板目录](./templates/) 中对应的模板在 Obsidian 编写，再通过导入命令一键写入：

```powershell
# 导入一条开发短记（TIL）
npm run import:obsidian -- "E:\Aurora-writing\til\redis-cache.md" --type devlog --tag "Java 与缓存" --related "redis-core" --publish

# 导入一张速查手册
npm run import:obsidian -- "E:\Aurora-writing\cheatsheets\docker.md" --type cheatsheet --dir tools --tags "Docker,运维" --publish

# 导入一个技术词典词条
npm run import:obsidian -- "E:\Aurora-writing\glossary\rerank.md" --type glossary --dir ai --publish

# 导入一条站点更新记录
npm run import:obsidian -- "E:\Aurora-writing\changelog\v4-6.md" --type changelog --version "v4.6" --publish

# 导入一项精选工具推荐（正文自动成为 /picks/<id> 指南）
npm run import:obsidian -- "E:\Aurora-writing\picks\biome.md" --type pick --publish

# 导入一个开源仓库卡片
npm run import:obsidian -- "E:\Aurora-writing\opensource\demo.md" --type opensource --related "git" --publish

# 更新「目前工作」「年度目标」「关于」单页（id 为 about / now / goals）
npm run import:obsidian -- "E:\Aurora-writing\pages\now.md" --type page --id now --update --publish

# 导入专题笔记并指定专题顺序、标签和难度
npm run import:obsidian -- "E:\Aurora-writing\notes\rag-chunk.md" --type note --dir ai --series rag-and-agent --series-order 3 --tags "RAG,切分" --difficulty intermediate --draft

# 查看全部 9 类集合的草稿，或一键切换任意集合的发布 / 草稿状态
npm run notes -- drafts --type all
npm run notes -- publish redis-cache --type devlog
npm run notes -- draft docker --type cheatsheet
```

短记里通过 `related: ["redis-core"]` 或 `link: "/notes/redis-core"` 关联的文章，会在阅读页底部的「相关开发短记」中自动双向出现。

路线条目使用不带路径和扩展名的 ID，例如 `'git'`。在 `TRACKS` 中找到 `id: 'tools'`，按学习顺序编辑 `ids`。可补充的文章放入 `optional`，不会增加主线总数。若要新增分类，需要同步 [内容字段枚举](../src/utils/note-index.ts)、`ShelfId`、`SHELVES` 和对应图标。

### 文章纠错与反馈入口

每篇技术笔记底部都提供「发现错误或有更好的解释？ · 提交纠错 / 联系作者」入口：

- 点击「提交纠错」会自动定位当前阅读章节，生成包含文章标题、章节名称、带锚点的页面地址与问题说明的反馈草稿。
- 若博客源码仓库已公开，可在 [src/data/site.ts](../src/data/site.ts) 的 `PROFILE.repo` 中填入 `owner/repo`（例如 `'vcsos/aurora-guide'`），弹窗会自动显示「前往 GitHub 提交 Issue」直达链接。
- 若 `PROFILE.repo` 留空（私有仓库或未公开源码），弹窗只提供「复制反馈内容」与「发送邮件反馈」入口，点击「联系作者」会跳转到 `/about#contact`。

### 改项目、推荐和联系方式

- **项目**　直接编辑 `src/content/projects/<id>.md` 的 frontmatter（`question` 是卡片问题、`stack` 是简短技术栈、`footStack` 在手记底部、`posts` 是关联笔记 ID、`intro` 与 `detail` 参与搜索）。若要增加带内置交互演示的新项目，再同步扩展 `ProjectDemo.astro` 与 `128×128` 主题 SVG。
- **推荐**　直接编辑 `src/content/picks/<id>.md`：有现成笔记时把 `shareHref` 写成 `'/notes/git'`；有独立指南时写 `hasGuide: true`（或结构化 `guide`）并让正文成为 `/picks/<id>` 指南页。`year` 用数字，`category` 取 `'AI编程'` 或 `'效率开发'`，图标与预览在 `src/data/pick-art.ts` 使用相同 ID。
- **全局配置**　[src/data/site.ts](../src/data/site.ts) 已精简为纯站点全局配置（`SHELVES`、`TRACKS`、`SERIES`、`PROFILE`），不再存放旧版重复数组。
- **联系**　修改 `PROFILE.email` 后验证复制和手动复制弹窗。微信图片默认是 `public/assets/wechat-qr.webp`，换图后检查 [about.astro](../src/pages/about.astro) 中的宽高与替代文字。改 GitHub 账号还需同步 `github`、`githubHandle`、`brandTag`、`repo` 及搜索结果中的仓库前缀。
- **页脚备案号与 RSS**　编辑独立文件 [src/data/footer-filing.html](../src/data/footer-filing.html) 填入 ICP / 公安备案号即可全站居中展示；页脚右侧已内置「RSS」文本链接直达 `/rss.xml`。

### 改颜色、字号、宽度和排版

先在浏览器开发者工具里选中元素，临时调整生效的 CSS 变量，确认后再改下表的源文件。涉及全站规范时同步 [DESIGN.md](../DESIGN.md)。

| 需求 | 文件 | 搜索这些变量或选择器 |
| --- | --- | --- |
| 调整全站窗口式代码块、颜色与字号 | [style.css](../src/styles/style.css) | `--code-surface`、`--code-head`、`--keyword`、`--identifier`、`--literal`、`.snippet`、`.snippet-head`、`.snippet-dots`、`.source-line`（覆盖 9 大 Markdown 集合） |
| 调整顶部高度、留白、普通页宽 | [style.css](../src/styles/style.css) | `--bar`、`--gutter`、`--section-gap`、`--wrap-max`、`--case-max`、`--letter-max` |
| 调整阅读页版心宽度与 Aa 档位 | [style.css](../src/styles/style.css) · [reader.css](../src/styles/reader.css) | `--reading-max`（1560px）、`--reading-fluid`（93%）、`--reading-center-max`（979px）、`--reader-comfort`（660px）、`--reader-standard`（810px）、`--immersive-max`（830px）。`.reading` 独立居中且禁止混用 `.wrap`。 |
| 首页、分类、项目、推荐、关于页 | [pages.css](../src/styles/pages.css) | `.hero-copy`、`.shelves`、`.project`、`.demo`、`.pick-grid`、`.contact-cards` |
| 阅读器正文、图片、代码、目录 | [reader.css](../src/styles/reader.css) | `.chapter`、`.plate`、`.illustration`、`.snippet`、`.chapter-list`。图片最大高度变量 `--image-max` 在 `style.css`。 |

例如想减小首页主标题，在 `style.css` 中找到 `:root` 下的 `--fs-hero: 3.5rem`，先试 `3.25rem`，再查同名变量的手机断点。只想改变首页标题与简介的距离时，在 `pages.css` 中找 `.hero-copy` 的 `gap`，不要修改所有页面共用的间距值。

站点浅色看 `:root`，深色看 `:root.night` 和 `body.night`。暖白是阅读器的 `main[data-paper="1"]`。Aa 的个人设置会覆盖部分默认值，调试时先点击「恢复默认设置」。中文字体由 `@fontsource-variable/noto-sans-sc` 与 `@fontsource-variable/noto-serif-sc` 自动提供全字库分片，无需手工维护 `@font-face`。

### 学习数据备份与恢复

收藏（文章与章节）、已读、阅读历史和位置、划线与批注、待复习清单、近 365 天阅读足迹、Aa 阅读偏好、深浅主题及首页动画开关都保存在当前浏览器，也可直接进入 `/study`「我的学习」集中查看、管理、导出、导入或清理失效记录。换设备、换域名、切换端口或清除站点数据前，请先导出。备份是明文 JSON，包含阅读历史，请自行保管。文件只在浏览器本地处理，不上传服务器。

1. 按 **Ctrl+K / ⌘K**，手机可点顶栏的搜索按钮。在查找弹窗底部点「备份与恢复」→「导出 JSON」，保管好 `aurora-study-*.json`。
2. 在目标浏览器打开同一入口，点「选择备份文件」，选择不超过 5 MB 的 JSON。核对本机、文件、恢复后三组数量。只处理当前公开文章，已下架、草稿和未知 ID 会跳过。本机已有的下架文章记录不随文件导出，也不会被替换。选错文件可点「取消导入」。
3. 默认「合并」会合并收藏和已读，按最后更新时间保留每篇较新的进度，时间相同时保留本机记录。只有希望用备份覆盖本机学习记录时才选「替换当前记录」。想保留本机字号、纸色等设置，取消勾选「同时恢复备份中的阅读偏好与外观」。
4. 点「确认合并」或「确认替换当前记录」。浏览器会先请求下载 `aurora-before-restore-*.json`，再写入新记录。若浏览器拦截下载，在关闭面板前点「再次下载恢复前的备份」。其他标签页若改变了记录，核对更新后的预览再确认。
5. **恢复错了**，重新选择对应的 `aurora-before-restore-*.json`，选「替换当前记录」并确认。需要一并还原外观时保留勾选。若提示存储空间不足，本次写入会撤回，清理空间后可重试。

## 7 发布前检查

首次准备环境请看 [项目说明](../README.md)。在项目根目录逐条执行，遇到错误先处理当前步骤。

```powershell
Set-Location -LiteralPath 'E:\AIAuroral-guide'
npm run lint
npm run check
npm run build
npm test
npm run audit -- --dist
npm run build -- --base /aurora --outDir .astro/subcheck
npm run audit -- --dist .astro/subcheck --base /aurora
# 复查结束后清理本次生成的 .astro/subcheck
npm run preview
```

- `npm run lint` 由 [biome.json](../biome.json) 驱动，毫秒级检查 `src/`、`scripts/` 与 `tests/` 中的未使用变量/导入及潜在逻辑缺陷。
- `npm run build` 会在生成搜索索引前先检查笔记源文件、阅读时长合理性（按中文字数 + 英文词数 + 代码行数核对 `minutes`）、配图、`site.ts` 关联与 Astro 模板静态链接，在 `astro build` 清理草稿旧图副本、生成 OG 封面与 `800w` 响应式 WebP 配图后再核对 `dist/` 页面（含跨集合 `/tags/<tag>` 与草稿独占标签隔离）、图片（含 `srcset`）、站内路径、阅读器章节锚点与搜索索引。
- 自动检查报错统一按 `相对路径:行:列 [出错目标] 原因` 输出（在 `site.ts` 或 JSON 中还会附带字段路径，如 `TRACKS[0].ids[1]`），可直接跳到对应源文件或构建 HTML 排错，失败时返回非零退出码。
- 构建后检查每个 CSS 文件里的本地 `url(...)`，相对路径以样式表为准。子路径部署可执行 `npm run build -- --base /aurora`，再用 `npm run audit -- --dist --base /aurora` 复查。若报部署前缀或大小写错误，根据输出定位到源样式或组件。切回根路径时重新执行 `npm run build`。
- 搜索验收可输入 `redis缓存穿透`、`java线程池` 和 `springboot`。标题、章节标题、摘要和正文依次参与排序，词频用于同级排序。另开同一站点的标签页，切换主题、收藏、已读或 Aa 后，确认另一页同步更新。进度同步只刷新记录，不会强制另一页滚动。
- 不触发构建时，可单独运行以下只读检查命令：

| 只读检查命令 | 用途 |
| --- | --- |
| `npm run audit` | 检查源文件、关联与 `public/search-index.json`；若已存在 `dist/`，一并复查构建产物与 `dist/search-index.json` |
| `npm run audit -- --source` | 仅检查笔记 ID、YAML 字段、配图、`site.ts` 关联及 `.astro` 模板静态链接 |
| `npm run audit -- --index` | 检查源文件并核对已生成的 `public/search-index.json` 是否过期 |
| `npm run audit -- --dist` | 强制核对 `dist/` 静态产物、章节锚点与搜索索引（子路径可用 `-- --dist --base /aurora`） |

- `preview` 服务启动后，打开终端显示的地址。修改源码后需要重新构建才能在预览服务里看到新版。开发时用 `npm run dev`。
- [ ] 在首页、分类、搜索和目标文章之间往返，检查标题、摘要、目录与锚点。若改了关联数据，再点开对应的项目、路线或推荐。
- [ ] 至少检查 1440 px 与 390 px，切换浅色、深色和阅读暖白。测试中文搜索、一次 Esc 关闭弹窗、配图放大、复制代码。

## 8 国内云服务器上线部署（`aauroral.cn`）

正式域名已在 [astro.config.mjs](../astro.config.mjs) 中配置为 `https://aauroral.cn`，构建时会自动生成：

- 全站 Canonical、Open Graph、Twitter 大图卡，以及首页 `WebSite`/`Person`、笔记 `Article`、短记与速查表 `TechArticle` + `BreadcrumbList` JSON-LD；
- 静态 SEO 与订阅端点：`/robots.txt`、`/sitemap.xml`、`/rss.xml`（页脚自带 RSS 直达入口，自动排除草稿并兼容子路径）；
- 性能优化资产：原生 `<script type="speculationrules">` 悬停温和预渲染、宽度 > 960px 文章配图的 `800w` 响应式 WebP 变体（`/assets/articles/responsive/`）及正文首图 `fetchpriority="high"`。

### 搜索收录、分享与字体检查

- 学习中心 `/study/` 不进站点地图，页面输出 `noindex, nofollow`。普通搜索引擎须能访问该页才能读到这条声明，不要再给通用爬虫组添加该路径的 `Disallow`。[Google 的 noindex 说明](https://developers.google.com/search/docs/crawling-indexing/block-indexing) 解释了两条规则的关系。搜索索引 JSON 与被单独禁止的爬虫仍受 `robots.txt` 限制。子路径托管时，爬虫只会读取域名根目录的 `robots.txt`，需把子路径规则合入域名级配置。
- [分享图端点](../src/pages/og/%5B...slug%5D.png.ts) 只输出 `/og/default.png` 和已发布笔记的 `/og/notes/<id>.png`。标题、分类和首发日期来自笔记，插图复用 `public/assets/icons/<dir>.svg`。调整文字排版请修改 [分享图生成器](../src/utils/og-card.ts)。构建时用 fontkitten 读取本地 Noto Sans SC 字形，再用 Sharp 输出 1200×630 PNG，无需向系统安装字体。长标题优先保留英文词组，最多显示三行。预览时打开 `/og/notes/git.png` 检查排版，核对笔记的 Open Graph、Twitter 和 Article 图片地址。平台可能缓存旧图，发布后按需刷新平台缓存。
- HTML 压缩由 Astro 处理。阅读器通过 Vite 的 `?url` 获取独立宋体 CSS 地址，默认无衬线和仅打开 Aa 都不请求该文件。用浏览器网络面板禁用缓存，首次改选宋体后应出现一份样式表和所需字库分片。刷新后确认 `a2-reader` 偏好与深色主题仍然生效。同步部署新版 Nginx 或 Caddy 的 CSP 哈希，否则旧策略会阻止阅读器初始化。

### 敏感信息隔离红线（不会提交到 Git）

- [.gitignore](../.gitignore) 已显式忽略 `.env.*`（仅放行不含真实参数的 [.env.deploy.example](../.env.deploy.example)）、`*.pem`、`*.key`、`*.crt`、`*.pfx`、`*.p12`、`*.tar.gz`。
- 服务器公网 IP、SSH 端口/私钥路径、TLS 证书私钥仅存放在**本机 `.env.deploy`** 或**云服务器 `/etc/nginx/ssl/`** 中，绝对不写入源码、Nginx 模板或部署脚本。
- [deploy-server.ps1](../scripts/deploy-server.ps1) 在每次执行前都会自动校验 `.env.deploy` 未被 Git 跟踪；若被误加入暂存区会立刻中止发布。

### 安全防护与反爬虫策略

- **恶意爬虫与漏洞扫描拦截**：[nginx-aauroral.conf](./deploy/nginx-aauroral.conf) 与 [robots.txt.ts](../src/pages/robots.txt.ts) 协同拦截漏洞扫描器（`sqlmap`、`nikto`、`nuclei` 等）、高频商业/AI 采集器（`Bytespider`、`GPTBot`、`AhrefsBot`、`SemrushBot`、`Scrapy` 等）及 `.php` / `wp-admin` / `.env` / `.git` 等探测路径，统一用 Nginx `444` 零字节断连以保护按量带宽；正常搜索引擎（Google / 百度 / Bing）与微信分享预览不受影响。
- **防盗链、防陌生域名绑定与限流**：文章配图 `/assets/articles/` 启用 Referer 防盗链；端口 80/443 配置 `default_server` 拒绝直接扫 IP 或恶意域名绑定；单 IP 分层速率与并发限制返回 `429`，并由 `fail2ban` 的 `[nginx-limit-req]` 规则自动封禁反复刷流量的 IP。
- **浏览器与主机安全**：HTML 页面附带完整 `Content-Security-Policy`（全站零第三方域名外链脚本/样式）、`HSTS`、`Permissions-Policy` 与 `COOP`；内嵌 JSON 数据块统一经 `safeJsonHtml()` 转义防 `</script>` 闭合；已跑过阶段 1 的旧服务器可执行 `sudo bash /root/init-nginx-acme.sh --harden-host` 一键补装 `fail2ban`、Ubuntu 自动安全补丁与内核网络防护。

### 双 SSH 身份与目录隔离

![Aurora 双 SSH 安全部署与 GoAccess 零脚本统计拓扑图](./images/deploy-pipeline.svg)

云服务器维护与日常博客发布采用两套完全分离的 SSH 身份：

| 用途 | SSH 账户 | 本机私钥示例 | 服务器权限范围 |
| --- | --- | --- | --- |
| 系统管理、Nginx、证书与安全加固 | `root` | `C:\Users\<用户名>\.ssh\_auroral-guide.pem` | 仅在初始化（`--prepare`）、主机加固（`--harden-host`）与开启 HTTPS（`--enable-https`）时使用 |
| 博客日常发布、版本切换与回滚 | `aurora-deploy` | `C:\Users\<用户名>\.ssh\aurora-deploy` | 普通非特权用户（无 `sudo`），仅对 `/var/www/.aurora-publish/` 拥有写权限 |

### 预览与首次发布

1. 把 [初始化脚本](./deploy/init-nginx-acme.sh) 和 [Nginx 模板](./deploy/nginx-aauroral.conf) 上传到服务器同一目录（如 `/root/aurora-setup/`），并在 Linux 上清理可能的 Windows 换行符（`sed -i 's/\r$//'`）。备案前不要配置 DNS。旧版阶段一也需要重跑新版 `sudo bash init-nginx-acme.sh --prepare`。此步骤包含主机加固，已有 HTTPS 时会拒绝降级。`--harden-host` 只更新主机安全设置。
2. 默认预览仅限服务器本机回环访问（外网直接访问公网 IP 会返回 `403`）。备案前推荐使用 **SSH 加密隧道**在本机浏览器安全预览（无需在安全组额外开端口）：
   ```powershell
   ssh -i "$HOME\.ssh\aurora-deploy" -p 22 -N -L 127.0.0.1:8080:127.0.0.1:80 -o ExitOnForwardFailure=yes aurora-deploy@<ECS公网IP>
   # 保持终端运行，本机浏览器访问 http://127.0.0.1:8080，按 Ctrl+C 结束预览
   ```
   如需临时公网 IP 预览，初始化时加 `--preview-ip <自己的家庭宽带出口IPv4>`；不带此参数重跑即可收回授权。ACME 校验仅开放独立验证目录。
3. 初始化会创建普通用户 `aurora-deploy` 和 `/var/www/.aurora-publish/` 发布目录，并建立 `/var/www/aauroral.cn/current -> /var/www/.aurora-publish/current`。管理员为 `aurora-deploy` 单独安装 Ed25519 公钥（`/home/aurora-deploy/.ssh/authorized_keys`，权限 `600`），不授予 `sudo` 权限；核对服务器 SSH 主机指纹并记录到本机 `known_hosts`；首次迁移前保留旧站备份。
4. 本机将 `.env.deploy.example` 复制为 `.env.deploy`，填入 `DEPLOY_HOST`（ECS 公网 IP）、`DEPLOY_PORT=22`、`DEPLOY_USER=aurora-deploy`、`DEPLOY_DIR=/var/www/aauroral.cn` 和绝对路径 `DEPLOY_KEY=C:\Users\<用户名>\.ssh\aurora-deploy`（脚本使用 `BatchMode=yes`，若私钥设置了口令请先启用 Windows `ssh-agent` 服务并执行 `ssh-add` 解锁）。不要提交本机配置、实际地址或密钥。

```powershell
# 本地检查与打包，不连接服务器
powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun
# 正式上传前确认预览范围及发布目标
powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1
```

上传后分别校验脚本与压缩包的 SHA-256。[切换脚本](./deploy/publish-release.sh) 通过文件锁串行执行，原子替换 `/var/www/.aurora-publish/current`。Nginx 和 Caddy 从 `/var/www/aauroral.cn/current` 读取静态文件。回环请求校验首页和搜索索引，失败自动回退。成功后保留上个版本 `/var/www/.aurora-publish/.prev`。已有旧版 `/var/www/aauroral.cn.prev` 备份不会被覆盖。`-SkipBuild` 复用已有产物，仍运行测试和产物审计。

### 增量发布与离线演练

默认发布会用 SSH 读取当前版本的 SHA-256 清单。[打包脚本](../scripts/package-release.mjs) 比较路径和内容，打包完整清单及变更文件。字体、图片和 HTML 均可复用。首次发布没有基线时自动全量发送。输出的字节数只统计站点压缩包，不包括 SSH、清单查询与脚本传输。

```powershell
# 将上次根路径 dist 的副本放在 .astro/previous 后，对比本次构建，不访问服务器
powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun -BaselineDir .astro/previous
# 如需强制全量发布，在正式命令中使用 -Full。下面只演练全量打包
powershell -ExecutionPolicy Bypass -File scripts/deploy-server.ps1 -DryRun -Full
```

远端在锁内创建空版本目录，仅补入清单列出的复用文件。已删除页面、退回草稿的笔记及其专属封面不会从旧版本带回。切换前核对文件数和每个文件的 SHA-256。若远端基线在上传期间变化或文件损坏，校验失败会保留原站。确认原因后重试，必要时使用 `-Full`。本机和远端脚本必须配套使用，勿用旧脚本解压新包。磁盘仍需容纳新旧版本和临时文件。

### 备案通过后

1. 填写 [页脚备案信息](../src/data/footer-filing.html) 并重新发布。再为裸域和 www 配置 A 记录，等待 DNS 生效。
2. 执行 `sudo bash init-nginx-acme.sh --enable-https --email 你的邮箱`。脚本固定 acme.sh 3.1.8 并校验归档和可执行文件。已有版本校验失败时先核对来源及升级差异。配置测试或加载失败时会恢复旧文件。检查证书、域名跳转和定时续签任务。
3. 使用 [Caddy 备选模板](./deploy/Caddyfile) 时同样需要预先准备发布账户与目录。域名就绪后切换监听服务，避免端口冲突。Nginx 限流和 fail2ban 规则仅适用于 Nginx。

### 零前端脚本私密访问统计（GoAccess + 首页密保网页入口）

站点坚持 **0 KB 前端统计脚本、0 Cookie、0 隐私弹窗**，直接在云服务器通过 [setup-goaccess.sh](./deploy/setup-goaccess.sh) 定时解析 Nginx 的 `combined` 访问日志（`/var/log/nginx/aauroral.cn.access.log`），把统计报表与增量数据库保存在 Web 根目录之外的 `/var/lib/goaccess/aauroral/`，并可选开启受 Nginx Basic Auth 保护的网页入口，与首页 Hero 区「访问统计」密码弹窗直连：

1. **开启首页网页密保入口（推荐）**：将 [setup-goaccess.sh](./deploy/setup-goaccess.sh) 上传至服务器，以 `root` 运行一次并按提示输入管理员密码：
   ```bash
   sudo bash setup-goaccess.sh --enable-web --user aurora --run-now
   ```
   - 脚本会自动安装 `goaccess` 与 `apache2-utils`，以 **bcrypt** 哈希将密码写入 `/etc/nginx/.htpasswd-analytics`（绝不进 Git），生成 `/etc/nginx/snippets/aurora-analytics.conf` 映射 `https://aauroral.cn/_analytics/`（显式屏蔽 `/_analytics/db/` 与隐藏文件、附加 `X-Robots-Tag: noindex, nofollow`、`2r/s` 限流与 `fail2ban` `[nginx-http-auth]` 5 次输错封禁 1 小时），并注册 `/etc/cron.d/aurora-goaccess` 每日凌晨 `03:30` 原子刷新报表。
   - 随后打开网站首页点击「访问统计」按钮，在 Aurora 弹窗中输入账号与密码，通过 Nginx 服务端真鉴权后即可直接在新标签页查看完整的 GoAccess 图表报表（本地 `npm run dev` 环境会提示服务器启用命令）。
2. **纯离线查看模式（不开启网页入口）**：若只希望通过命令行拉取，去掉 `--enable-web` 运行 `sudo bash setup-goaccess.sh --run-now`，再按需查看：
   ```powershell
   # 方式 A：拉回本机离线用浏览器打开
   scp -i "$HOME\.ssh\_auroral-guide.pem" root@<ECS公网IP>:/var/lib/goaccess/aauroral/report.html .\aurora-report.html

   # 方式 B：临时 SSH 端口转发（浏览器打开 http://127.0.0.1:18080/report.html，用完 Ctrl+C 即停）
   ssh -i "$HOME\.ssh\_auroral-guide.pem" -L 18080:127.0.0.1:18080 root@<ECS公网IP> "python3 -m http.server 18080 --bind 127.0.0.1 --directory /var/lib/goaccess/aauroral"
   ```

### 日常安全复查

- `npm audit --registry=https://registry.npmjs.org` 检查依赖。`npm run audit` 检查内容和产物。CI 另行检查敏感文件、依赖公告和离线回滚，Dependabot 更新提交到开发分支。
- 九类内容统一检查草稿配图。Markdown 支持无属性行内排版标签，HTML 示例使用代码围栏，配图由导入器转换为站内路径。公开仓库中的草稿源码仍可被读取，私人内容留在本机写作库。
- CSP 仅允许两个经 SHA-256 校验的同步初始化脚本，并附加 W3C 标准 `'inline-speculation-rules'` 放行 `<script type="speculationrules">`（仍保持零 `'unsafe-inline'`）。修改主题或阅读器首屏引导代码后，同步更新 Nginx 和 Caddy 哈希并验收。滚动更新时先兼容新旧哈希，确认发布后移除旧值。

- [ ] 检查浏览器控制台及网络请求，确认无报错、无资源 404、页面无整体横向滚动。
- [ ] 涉及发布、导入或自动检查脚本时运行 `npm test`。发布新文章时确认构建结果里的搜索条目和配图一致。
- [ ] 在另一个终端运行 `git status --short` 和 `git diff --stat`。确认包含新文章、成品图、改动的索引及必要的字体文件，排除原稿、原图和个人配置。
- [ ] 部署 `dist/` 的内容。若部署在子路径，用实际前缀构建并验证搜索、图片、导航和正文链接。不要直接双击 HTML 文件验收。

例如，站点地址以 `/aurora/` 开头时，在 `astro.config.mjs` 的 `defineConfig({ ... })` 内、`output` 同级添加 `base: '/aurora'`，然后重新构建。若站点直接使用域名根路径，保持当前配置即可。参见 [Astro 的 base 配置](https://docs.astro.build/en/reference/configuration-reference/#base)。

## 9 常见问题

| 现象 | 先检查 |
| --- | --- |
| 构建提示字段类型错误 | 比对第 2 节。日期、分类和标题写字符串，分钟数用正整数，`license`、`draft` 用布尔值。按报出的文件与行号修正对应 YAML 字段。 |
| 报错提示笔记 ID 重复或非法 | 检查报出的两个 `.md` 文件路径（不同子目录下的同名文件也共用同一 ID）。文件名仅用小写英文、数字和单短横线，不能使用保留名 `category`。 |
| 报错提示图片不存在、大小写不匹配或哈希校验失败 | 旧文章核对 `public/assets/articles/` 的真实目录与文件名大小写（如 `Tools`），正文路径以 `/assets/` 开头且不要带 `/public`。导入图片确认 `src/note-images/<哈希>.webp` 存在且未被手工修改，必要时用 `import:obsidian -- --update` 重新生成。 |
| 报错提示关联 ID 不存在或主线分类不一致 | 按报出的 `src/data/site.ts` 行列与数据路径（`TRACKS`、`PROJECTS`、`SOURCE_NOTES`、`PICKS_DATA`）核对拼写。路线主线 `ids` 必须与路线同分类，跨分类文章放入 `optional`。无独立 `guide` 的推荐条目不能指向 `/picks/<id>`。需要临时下线文章请用 `npm run notes -- draft <id>` 保留源文件以兼容撤稿隐藏。 |
| 报错提示缺少锚点或章节不一致 | 按报错文件和行号检查标题末尾的 `{#id}` 是否重复、误删或拼错。先恢复旧 ID，再检查站内链接。不要靠重排对照表消除报错。详见[固定章节链接](#固定章节链接)。 |
| 报错提示链接超出部署路径 | 子路径部署（如 `base: '/aurora'`）时，检查报错 HTML 对应的 `.astro` 模板是否漏掉了 `withBase()`，笔记配图是否使用了 `/assets/...` 站内路径。 |
| 报错提示搜索索引已过期或不一致 | 运行 `npm run search:index` 刷新 `public/search-index.json`；若同时存在旧的 `dist/`，运行 `npm run build` 同步更新静态产物。 |
| 报错提示知识关联缺少、重复或草稿泄漏 | 确认跨篇链接写在正文而非代码围栏内，目标文章已公开，检查 [site.ts](../src/data/site.ts) 关联字段是否有拼写或重复项，然后重新运行 `npm run build`。 |
| 发布脚本提示 `请先配置专用账户 aurora-deploy` | 检查本机 `.env.deploy`，将 `DEPLOY_USER` 改为 `aurora-deploy` 并填写专用私钥绝对路径 `DEPLOY_KEY`（不要用 `root` 或 `.pub` 公钥）。 |
| 普通 SSH 可登录，但 `deploy-server.ps1` 报认证失败 | 部署脚本启用了 `BatchMode=yes`（禁用交互口令）。若部署私钥设置了口令，请以管理员身份启用 Windows `ssh-agent` 服务并在当前窗口执行 `ssh-add` 加载私钥。 |
| 备案前访问公网 IP 返回 `403` | 默认预览配置仅放行服务器回环 `127.0.0.1`，请使用第 8 节的 SSH 隧道命令在 `http://127.0.0.1:8080` 预览，或显式带 `--preview-ip` 重跑 `--prepare`。 |
| 搜索找不到文章 | 先用 `npm run notes -- list` 确认它是公开状态。刷新页面重新载入索引，静态站需重新构建。 |
| 首页精选和搜索推荐不同 | 检查文章的 `featuredOrder`，重新构建，并确认浏览器没有缓存旧版 `search-index.json`。 |
| 同名附件冲突 | 在原稿里补全相对路径，例如 `![截图](../assets/inbox/log.png)`，再用 `--dry-run` 复查。 |
| 更新时提示目标已存在 | 检查是否使用相同库根、原稿路径和 ID。仅在确认同来源、需要更新副本时加 `--update`。 |
| 导入后找不到图片 | 草稿用 `npm run dev:drafts` 查看。确认 `src/note-images/` 的成品随笔记一起保存，发布后重建。旧文章另检查 `public/assets/articles/` 下的大小写和扩展名。 |
| 手机菜单跟桌面导航不一致 | 同时检查 `Header.astro` 与 `finder.ts` 的 `openMenuModal`。 |
| 修改保存后界面没变化 | 检查当前打开的是开发服务还是旧的静态预览，再确认编辑的是 `src/` 中的源文件。 |

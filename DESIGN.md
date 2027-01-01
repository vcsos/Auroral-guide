---
title: "Aurora · 生存与认知"
scope: "aurora-astro"
version: "2.0"
status: "已确认 · Aurora Astro 站点前端设计与交互唯一依据"
units: "长度用 CSS px 或注明的相对单位，行高为无单位倍数。各组键名就是目标 CSS 自定义属性名。"
tokens:
  light:
    --bg: "#FDFDFB"
    --paper: "#FFFFFF"
    --nav: "#FDFDFB"
    --ink: "#152134"
    --text: "#344254"
    --muted: "#58687D"
    --line: "#DAE1E6"
    --control-line: "#728397"
    --hover: "#F1F3F5"
    --blue: "#235DA3"
    --pale: "#EDF3F8"
    --on-blue: "#FFFFFF"
    --focus: "var(--blue)"
    --code-paper: "#F5F7F9"
    --code-ink: "var(--ink)"
    --code-line: "var(--line)"
    --comment: "var(--muted)"
    --keyword: "var(--blue)"
    --identifier: "var(--ink)"
    --literal: "var(--text)"
    --function: "var(--blue)"
    --scrim: "rgb(21 33 52 / 38%)"
    --shadow: "none"
    --overlay-shadow: "0 12px 32px rgb(21 33 52 / 14%), 0 2px 8px rgb(21 33 52 / 8%)"
  fonts:
    --body-face: '"Aurora Sans", "Aurora Symbols", "Aurora Sans Fallback", system-ui, sans-serif'
    --display: 'var(--body-face)'
    --mono: '"JetBrains Mono", "Aurora Sans", "Aurora Symbols", "Aurora Sans Fallback", monospace'
    --reader-font: "var(--body-face)"
    --reader-misans: '"Aurora MiSans", var(--body-face)'
    --reader-serif: '"Aurora Serif", "Aurora Symbols", "Aurora Serif Fallback", serif'
    --regular: 400
    --medium: 500
    --semibold: 600
    --bold: 700
  type:
    --fs-body: "1.125rem"
    --fs-brand: "1.5rem"
    --fs-hero: "3.5rem"
    --fs-h1: "2.25rem"
    --fs-subtitle: "1.375rem"
    --fs-h2: "1.625rem"
    --fs-h3: "1.25rem"
    --fs-row: "1.125rem"
    --fs-ui: "1rem"
    --fs-meta: "0.875rem"
    --fs-small: "0.8125rem"
    --fs-code: "0.9375rem"
    --fs-inline-code: "0.88em"
    --lh-hero: 1.18
    --lh-title: 1.35
    --lh-heading: 1.5
    --lh-row: 1.55
    --lh-ui: 1.5
    --lh-meta: 1.6
    --lh-prose: 1.85
    --lh-code: 1.75
    --lh-table: 1.7
  reader:
    --reader-size: "18px"
    --reader-leading: 1.85
    --reader-gap: "1em"
    --reader-width: "100%"
    --copy-size: "var(--reader-size)"
    --copy-leading: "var(--reader-leading)"
    --reader-comfort: "660px"
    --reader-standard: "810px"
    --reader-full: "100%"
    --immersive-max: "830px"
    --reader-size-min: "14px"
    --reader-size-max: "24px"
    --reader-size-step: "1px"
    --leading-tight: 1.6
    --leading-normal: 1.85
    --leading-loose: 2.1
    --paragraph-xs: "0.75em"
    --paragraph-sm: "1em"
    --paragraph-md: "1.25em"
    --paragraph-lg: "1.5em"
  space:
    --s1: "4px"
    --s2: "8px"
    --s3: "12px"
    --s4: "16px"
    --s5: "20px"
    --s6: "24px"
    --s8: "32px"
    --s10: "40px"
    --s12: "48px"
    --s16: "64px"
    --s20: "80px"
    --nav-gap: "6px"
    --section-gap: "48px"
    --page-top: "48px"
    --page-bottom: "80px"
    --chapter-gap: "40px"
  layout:
    --bar: "76px"
    --gutter: "32px"
    --wrap-max: "1220px"
    --narrow-max: "894px"
    --case-max: "850px"
    --letter-max: "760px"
    --prose-max: "42em"
    --reading-max: "1560px"
    --reading-fluid: "93%"
    --reading-left: "clamp(212px, 14vw, 248px)"
    --reading-right: "clamp(190px, 13vw, 224px)"
    --reading-gap: "3.5%"
    --reading-center-max: "979px"
    --home-columns: "minmax(0, 5fr) minmax(0, 3fr)"
    --home-gap: "48px"
    --search-max: "480px"
    --search-height: "48px"
    --hero-max: "360px"
    --hero-height: "clamp(var(--hero-min), 27vw, var(--hero-max))"
    --hero-min: "280px"
    --hero-art-max: "42%"
    --shelf-columns: "repeat(4, minmax(0, 1fr))"
    --category-art: "64px"
    --project-art: "88px"
    --signature-art: "64px"
    --repo-columns: "minmax(0, 2fr) minmax(0, 3fr)"
    --toc-height: "48px"
    --toc-indent: "16px"
    --toc-max: "50dvh"
    --panel-max: "342px"
    --finder-max: "700px"
    --overlay-max: "calc(100dvh - 24px)"
    --diagram-max: "100%"
    --image-max: "78svh"
  controls:
    --radius-flat: "0px"
    --radius-code: "4px"
    --radius-control: "6px"
    --radius-block: "8px"
    --radius-panel: "12px"
    --rule: "1px"
    --border: "var(--rule) solid var(--line)"
    --code-preview: "22em"
    --code-copy-width: "7em"
    --indicator: "2px"
    --rail-size: "5px"
    --rail-color: "var(--control-line)"
    --rail-hot: "var(--muted)"
    --icon-sm: "16px"
    --icon: "20px"
    --hit: "44px"
    --dense-hit: "36px"
    --transition: "150ms"
    --reduced: "0ms"
  media:
    # 断点值供样式生成或手写媒体查询对齐。原生 @media 条件直接写数值。
    --bp-wide: "1200px"
    --bp-rail: "1010px"
    --bp-tablet: "800px"
    --bp-repos: "680px"
    --bp-phone: "600px"
    --bp-compact: "375px"
    --bp-tools: "520px"
  max1200:
    --reading-fluid: "94%"
    --reading-left: "194px"
    --reading-right: "170px"
    --reading-gap: "2.5%"
    --home-gap: "32px"
  max1010:
    --shelf-columns: "repeat(2, minmax(0, 1fr))"
    --bar: "68px"
    --gutter: "24px"
    --reading-left: "0px"
    --reading-right: "158px"
    --reading-gap: "4%"
    --fs-hero: "2.75rem"
    --fs-h1: "2rem"
    --home-columns: "minmax(0, 7fr) minmax(0, 5fr)"
    --home-gap: "32px"
  max800:
    --bar: "64px"
    --gutter: "24px"
    --reading-fluid: "calc(100% - 2 * var(--gutter))"
    --reading-right: "0px"
    --reading-gap: "0px"
    --home-columns: "minmax(0, 1fr)"
    --section-gap: "32px"
    --page-top: "32px"
    --page-bottom: "48px"
    --chapter-gap: "32px"
    --fs-hero: "2.5rem"
    --fs-h1: "1.875rem"
    --fs-h2: "1.5rem"
    --fs-code: "0.875rem"
    --hero-max: "320px"
    --category-art: "56px"
    --project-art: "72px"
  max680:
    --repo-columns: "minmax(0, 1fr)"
  max600:
    --gutter: "20px"
    --fs-body: "1.0625rem"
    --fs-brand: "1.375rem"
    --fs-hero: "2.125rem"
    --fs-h1: "1.625rem"
    --fs-subtitle: "1.125rem"
    --fs-h2: "1.375rem"
    --fs-h3: "1.125rem"
    --fs-row: "1.0625rem"
    --fs-code: "0.8125rem"
    --page-top: "24px"
    --chapter-gap: "28px"
    --search-height: "44px"
    --category-art: "40px"
    --project-art: "64px"
    --hero-min: "0px"
    --hero-max: "none"
    --hero-height: "auto"
  max375:
    --shelf-columns: "minmax(0, 1fr)"
    --gutter: "16px"
    --fs-hero: "1.875rem"
    --fs-h1: "1.5rem"
  variants:
    # 以下在站点深色或指定阅读纸张中生效。
    warm:
      --bg: "#FAF6ED"
      --paper: "#FFFAF1"
      --nav: "#FAF6ED"
      --ink: "#332C22"
      --text: "#433C33"
      --muted: "#665F52"
      --line: "#E0D9CB"
      --control-line: "#8C8272"
      --hover: "#F2ECE0"
      --pale: "#EFE8DA"
      --code-paper: "#F5EFE4"
    night:
      --bg: "#101821"
      --paper: "#16212D"
      --nav: "#101821"
      --ink: "#F1F4FF"
      --text: "#D8E1EB"
      --muted: "#ADBDD0"
      --line: "#354558"
      --control-line: "#71869A"
      --hover: "#1A2938"
      --blue: "#96C6FF"
      --pale: "#1E3044"
      --on-blue: "#101821"
      --code-paper: "#121F2C"
      --scrim: "rgb(4 9 15 / 72%)"
      --overlay-shadow: "0 16px 40px rgb(0 4 10 / 56%), 0 0 0 1px rgb(150 198 255 / 12%)"
---

# Aurora · 生存与认知｜前端设计规范

**版本边界**　本文是 Aurora Astro 静态站点当前的单一视觉与交互规范依据。页面事实以现有 Astro 路由、九大 Markdown 内容集合（`src/content/{notes,devlogs,projects,cheatsheets,glossary,changelog,picks,opensource,pages}/`）及全局配置（`site.ts`）为界。以后调整数值先改上方 YAML tokens，组件只引用对应 CSS 变量；新增交互规范必须同步写入本文。

**设计取向**　把这里当成一份能检索的个人工程笔记。首页第一眼看到「生存与认知」、Aurora 写什么、在哪里搜。列表靠题目和具体问题吸引点击。读到正文后，章节标题、代码和原图占主导。个人辨识度来自现有字标、亲历的工程取舍和关于页落款。

## 01　全站基础

### 来源与收口

`index.html` 定义外壳和资源顺序，`app.js` 决定哈希、模板、控件与状态，`content.js` 提供分类、路线、项目和标题等内容。文章数量、进度、日期和选读数随数据，禁止将截图数字写进样式或模板。下表记录改版前的六份样式及迁移口径。当前三层分工见第八节。

| 样式来源 | 统一规则 |
| --- | --- |
| `style.css` | 导航、首页与列表采用基础变量。删除四分类独立的 `--h`、`--tone` 取色，以及项目的 `--start`、`--end`、`--glow` 色层。 |
| `experience.css` | 路线、筛选与项目演示共享控件状态。`--accent`、`--signal` 归入 `--blue`，淡底归入 `--pale`。 |
| `reader.css` | 负责阅读网格、目录和正文结构。`--copy-size`、`--copy-leading` 只作阅读偏好的别名。 |
| `polish.css` | 把后置的导航、行、分隔线和项目修饰归回所属组件，清除失效底色和重复选择器。 |
| `typography.css` | 保留本地字形与字体分片，统一标题、正文、等宽字和语法高亮。 |
| `reading-tools.css` | 只让 Aa 的运行时值覆盖阅读范围。链接、提示块和纸张使用语义变量，避免另一套主题。 |

无论如何组织文件，样式优先顺序为基础值 → 当前主题 → 组件 → 断点 → 用户明确选定的阅读偏好。偏好仍受可用宽度和视口限制。`maxN` 为含等号的最大视口宽度，从大到小累积，未列的值继承。`media` 记录断点，原生媒体查询写等值字面量。`variants` 定义已启用的深色与暖白变量。别名随作用域重算，尤其是文章内的字号、行高和纸张颜色。

### 色彩和材质

- `--bg` 铺页面，`--nav` 铺顶栏，`--paper` 用于输入、浮层和纸白阅读区。默认保持平面，区块之间先用留白，其次用 `--rule` 的 `--line`。普通文本行、项目手记和引言用 `--radius-flat`，页面内元素阴影保持 `--shadow: none`，仅脱离文档流的浮层（弹窗、Aa 偏好、展开目录与浮动金句条）使用克制的 `--overlay-shadow` 拉开层级。深色模式启用更深的 `--scrim` 遮罩并同步在首屏前脚本还原主题类以消除深色刷新白屏闪动。
- `--ink` 给标题和当前层级，`--text` 给正文，`--muted` 给日期、描述和计数。唯一主色 `--blue` 用于链接、选中标记、阅读进度和焦点。`--pale` 只铺当前项或轻提示，蓝底文字用 `--on-blue`。分类靠名称和图形区分，状态靠文案、线型或实心图标区分。
- 移除紫蓝渐变、项目深色底、发光、彩色标签及每个分类的色盘。已有分类插图、项目插图统一为墨色轮廓加局部主色，保持相同视重，背景透明。原文截图与作者插图保留原色。功能图标沿用现有 SVG，继承文字色，常规 `--icon`，行内 `--icon-sm`。
- 鼠标移入策略严格按控件类型区分：
  - **无底框文本交互规则（全站硬性约定）**：所有水平标签切换（`.tabs button`、`.find-tabs button`、`.study-tablist button`）、二级导航（`.notes-nav a`）、分类筛选（`.filter a, .filter button`）以及页脚与行内文本操作按钮（`.foot button`、`.link`、`.back`、`.clear-filter`、`.retry`）在悬停时**严禁出现灰色背景底框（`background: none`）**，仅通过文字颜色变化（未选中 hover 变 `--blue`）配合底部 `--indicator`（2px）主色指示线或文字下划线反馈。
  - **图标与分段/描边控件**：顶栏图标按钮（`.utility`）、书签/关闭图标按钮及显式边框按钮（`.study-op`）允许使用 `--hover` 或 `--pale` 底色；二选一/三选一状态切换（如阅读状态、年份、交互实验模式）统一使用 `.study-options` 分段控件。
- 分类筛选栏（`.filter`）统一规则：所有分类筛选（全部文章、精选推荐、开发短记、技术词典）统一采用纯文本水平底线风格，计数以无括号 `<small>` 紧跟标签文字（如 `全部 18`），选中项添加 `.picked` 显示 `--blue` 文字与底部 2px 蓝线。
- 知识点标签（`.tag-chip`、`.tag-pill` 与标签详情标题）统一直接展示标签名称，**不加 `#` 前缀**。
- 控件圆角 `--radius-control`，代码行内底 `--radius-code`，整块代码、表格外框和媒体 `--radius-block`，浮层 `--radius-panel`。只对颜色、边线、透明度使用 `--transition`，减少动态效果时用 `--reduced`。禁止滚动触发逐卡入场、悬浮抬升和内容位移动画。

### 特色钢笔版画插图规范（Object Art）

首页分类插图（`java`、`ai`、`database`、`tools`）、实战项目插图（`interview`、`auth`）及关于页落款插图统一采用 **Aurora 钢笔版画排线插图风格（Editorial Technical Ink & Hatching SVG）**。**后续凡新增分类、实战项目、专题或模块主题插图，均须严格按本规范生成与验收，不得混入扁平彩块、3D 拟物或第三方套图。**

1. **标准画布与 SVG 骨架（必选复用）**
   ```xml
   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"
        fill="none" stroke="#152134" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">
     <defs>
       <pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
         <rect width="5" height="5" fill="#EDF3F8" stroke="none"/>
         <path d="M0 0V5" stroke-width="2.3"/>
       </pattern>
     </defs>
     <!-- 图形主体落在 [10, 118] 安全区内，画布保持透明无底框 -->
   </svg>
   ```
2. **四色严格色板（禁止引入第五种颜色或渐变）**

   | 角色 | 色值 | 对应变量 | 使用范围 |
   | --- | --- | --- | --- |
   | 主墨色轮廓与暗部实心 | `#152134` | `--ink` | 全部主/次描边、小面积实心暗部（如杯内液面、锁孔、核心节点） |
   | 纸白亮面与隔离护边 | `#FFFFFF` (`#fff`) | `--paper` | 物体受光主面填充（遮挡下层线条制造前后景），以及穿插处白护边 |
   | 排线底色 | `#EDF3F8` | `--pale` | 仅用于 `<pattern id="h">` 阴影排线底色，不单独做大块色底 |
   | 点睛主蓝 | `#235DA3` | `--blue` | 全图仅点缀 1–3 处焦点（轨道星点、状态灯、关键连接点或轨迹线），面积占比 ≤ 10% |

3. **斜排线阴影与三档线宽**
   - **标志性排线阴影（`fill="url(#h)"`）**：使用 `35°` 旋转的 `5×5` 细斜线图案（`stroke-width="2.3"`），仅铺在物体**左下暗面**、**投影底座**或**立体侧壁阴影区**，赋予线稿版画与机械制图质感。
   - **主轮廓线**：`stroke-width="3.1"`，统一 `stroke-linecap="round"`、`stroke-linejoin="round"`。
   - **内部次级细节与工程装饰**：`stroke-width="1.3"`–`2.0`（用于经纬线、标尺刻度、微星芒、内部纹理线）。
   - **前后景穿插隔离边（Halo Cutout）**：两条路径前后穿插时（如轨道绕星球、环绕盾牌），先画 `stroke="#fff"`（宽 `6`–`7`）的白护边再叠画主墨线；所有 `#235DA3` 点睛圆点统一加 `stroke="#fff" stroke-width="1.4"` 提亮边界。
4. **造型语言与深色模式兼容**
   - **造型气质**：结合轻微动态倾角（如 `-11°`、`-26°`、`±38°`）与克制的工程符号（标尺、脉冲波形、节点连线、十字星芒、轨道），画布透明无卡片外框，主体占 `128×128` 约 75%–85%。
   - **文件存放与引用**：统一存为精简手写/矢量 SVG 于 `public/assets/icons/<id>.svg`，通过 `objectArt(id)` 渲染并挂载 `.object` 类；显示尺寸遵循 `--category-art`（64px）、`--project-art`（88px）、`--signature-art`（64px）。
   - **深色模式自动适配**：站点深色模式及深色阅读纸张对 `.object` 统一执行 `filter: invert(1) hue-rotate(180deg)` 自动反转墨白并保蓝相——因此严禁使用杂色、透明度阴影或位图嵌入，生成后必须在浅色与深色模式下分别验收。

### 字阶与节奏

| 用途 | 字号 / 行高 | 字重与字体 |
| --- | --- | --- |
| 站名字标、首页主句 | `--fs-brand` / `--lh-title`、`--fs-hero` / `--lh-hero` | `--bold`，`--display` |
| 页面及文章标题 | `--fs-h1` / `--lh-title` | `--bold`，`--display` |
| 栏目、章、节 | `--fs-h2`、`--fs-h3` / `--lh-heading` | `--semibold`，`--display` |
| 文章行标题、项目链接 | `--fs-row` / `--lh-row` | `--semibold`，`--body-face` |
| 关于信件、项目叙述 | `--fs-body` / `--lh-prose` | `--regular`，`--body-face` |
| 阅读正文 | `--reader-size` / `--reader-leading` | `--regular`，`--reader-font` |
| 导航、搜索、筛选、表格 | `--fs-ui` / `--lh-ui`，表格用 `--lh-table` | `--medium`，表格正文用 `--regular` |
| 元数据、侧栏、代码工具 | `--fs-meta` / `--lh-meta` | `--regular`，当前项 `--semibold` |
| 辅助计数、来源、键位 | `--fs-small` / `--lh-meta` | `--regular`，数字等宽对齐 |
| 代码块、行内代码 | `--fs-code` / `--lh-code`，行内 `--fs-inline-code` 继承行高 | `--mono` |

界面默认 `--body-face`。标题使用无衬线。默认字形为 Noto Sans SC，宋体和 MiSans 均为可选阅读字体。长英文标识符必要时在行内断开，日期、数字与单位成组。标题自然折行，禁止以省略号截去关键技术名词。

**版心**　普通页宽取 `--wrap-max` 与视口扣除两侧 `--gutter` 的较小值。笔记和项目索引用 `--narrow-max`，项目详情用 `--case-max`，信件用 `--letter-max`，均居中且不超父级。页首、页尾和区块分别用 `--page-top`、`--page-bottom`、`--section-gap`。区块标题距内容 `--s4`，行内信息距 `--s2`，相邻控件距 `--s3`，常规列表行上下各 `--s4`。列和可换行子项允许收缩到零。


### 本地字体与资源构建

全站不依赖外部字体服务。首页、列表、导航、标题和默认内文共用 Noto Sans SC 的本地可变字重。`Aurora Sans`、`Aurora Serif`、`Aurora Symbols` 是本站分片的字体族名。Aa 仅改变段落、列表和表格等阅读内容。代码使用 JetBrains Mono，中文注释回退到默认无衬线。按钮始终用界面字体，打开 Aa 面板不会为了展示选项提前请求其他字库。

| 用途 | 文件与来源 | 加载时机 |
| --- | --- | --- |
| 默认无衬线 | `assets/fonts/subsets/sans-*.woff2`，由 Noto Sans SC 生成 | 按当页字符范围匹配 Latin、首页常用字、正文及扩展分片 |
| 宋体 | `assets/fonts/subsets/serif-*.woff2`，由 Noto Serif SC 生成 | 仅选中宋体或恢复已保存的宋体偏好后，按阅读内容请求 |
| MiSans | `assets/fonts/MiSans-Regular.otf` 原件 | 仅选中或恢复 MiSans 时请求，缺字转无衬线 |
| 补充字形 | `symbols-fallback.*.woff2`，由思源黑体生成 | 框线、箭头等 Noto 字库未覆盖的字符出现时请求 |
| 代码与键位 | `jetbrains-mono.woff2` | 代码、键位或技术栈使用等宽字体时请求 |

- `font-display: swap` 允许文字先行显示。各分片通过 `unicode-range` 精确匹配，不预加载完整中文字体；仅在 `http(s):` 协议下由 `index.html` 生成区预加载首页关键分片（`sans-latin`、`sans-home`），本地 `file://` 自动跳过以保持零报错。同时提供与目标字库度量对齐的本地回退族 `Aurora Sans Fallback`（`ascent-override: 116%`、`descent-override: 28.8%`、`line-gap-override: 0%`）与 `Aurora Serif Fallback`（`115.1%` / `28.6%` / `0%`），配合顶栏预留 `min-height: var(--bar)`，避免首次渲染和字体替换时的版面跳动。全量 Noto 与思源黑体源字库归档在 `tools/font-sources/`，仅供本地构建使用；`assets/fonts/` 只保留运行时子集、等宽字、原件 MiSans 与各自许可文件。MiSans 原文件不裁剪、不转码。
- 浏览器 `a2-reader` 按 `sans`、`serif`、`misans` 保存字体偏好。旧版数字 2 对应宋体，0 和 1 迁移为新默认无衬线。旧版无法区分主动选择 MiSans 和保存其他偏好时附带的默认值。需要 MiSans 的老读者可重新选择一次。其他阅读设置沿用已有值。
- 以已发布的数据为准。新增或修改 Markdown 时，先按原流程更新 `assets/text/`、`articles.js` 等文章数据。修改首页、组件和文案时直接重新构建字体。以下命令均在 `design-v4` 执行，静态浏览无需安装构建工具。

```sh
# 首次准备构建环境，使用 Python 3.10 或以上版本
python -m pip install -r tools/requirements-fonts.txt
# 增量更新分片（锁定既有分片哈希，仅向末尾追加新字符）
node build-fonts.mjs
# 大版本手动按全站字频重整全部分片
node build-fonts.mjs --rebalance
# 发布前只读检查
node build-fonts.mjs --check
```

- 构建脚本从 HTML、页面脚本、三个样式文件、笔记、项目和文章内容提取字符（兼容 `\uXXXX`、`\u{...}` 与 UTF-16 代理对转义）。基础拉丁字形单列，首页常用字优先分组，其余简体字每片最多 288 个目标字符。默认模式锁定 `assets/fonts/subsets/manifest.json` 已有分片的字符集合，新增文章只将新字追加到末尾分片（满 288 字后自动开新片），保障浏览器/CDN 长期缓存不失效；需要整体重排时使用 `--rebalance`。多片变更时自动并行编码，同步维护 `manifest.json`、`style.css` 末尾的 `@font-face` 生成区及 `index.html` 的预加载生成区。禁止手改生成区。发布时同批更新 HTML、CSS 与分片。
- 检查覆盖源字符、分片摘要、输出字形映射、字重轴、CSS 字符范围与首页预加载清单。已知系统符号和格式控制符单独列出，系统符号的形状随设备变化。遇到其他未覆盖字符时报告文件与码位并失败，先补足合法来源的字形再重新构建。搜索框输入和未发布内容可能使用系统字体回退。
- 验收使用全新浏览器上下文，关闭网络压缩，以资源响应体计数。首页目标为字体 ≤150 KB，页面合计 ≤500 KB。普通文章默认字体目标 ≤600 KB。再验证切换按钮、刷新恢复、重置、冷启动与本地离线打开。手动启用的整份 MiSans 和宋体增量单列。
- 本轮实测基线（15 个 WOFF2 分片、1,373 字符、0 缺字）：冷启动首页字体 97.9 KB、页面合计 280.1 KB（`reader.css` 延后至阅读页加载）；22 篇常规文章默认字体 324.3–395.4 KB；模拟 350 ms 字体延迟下首页与文章页 CLS ≤ 0.00006；打开 Aa 面板 0 B 额外请求，切换宋体与 MiSans 均按需加载，本地 `file://` 离线打开零报错零告警。运行目录 `assets/` 总计 10.3 MB（其中文章 29 张配图压缩后为 2.80 MB，已移除 `assets/downloads/` 与 `mermaid.min.js`，RAG 流程图改用主题自适应原生 SVG）。

### 全局外壳与查找

顶栏始终用普通版心和 `--bar` 高度，文章加宽只影响主区。保留跳至内容入口。左侧 Aurora 回首页，中间依次为**首页、技术笔记、实战项目、精选推荐、关于**五栏，右侧依次为**全文搜索、我的收藏、我的学习（`/study`）、主题切换**与 GitHub。当前栏目以文字加底线标明，悬停无灰底框。页脚左侧为站点版权署名，中部为独立 HTML 注入位（`src/data/footer-filing.html` → `.foot-filing`，用于填写 ICP 备案号 / 公安联网备案号等自定义信息，配置后全站统一展示、留空自动隐藏），右侧保留「我的学习」「目前工作」「年度目标」与无灰框「回到顶部 ↑」文本按钮。

- **≤800px** 主导航收入原菜单，保留站名、搜索、收藏、我的学习及菜单按钮。主题和 GitHub 经菜单访问。**≤600px** 隐去非必要文字和竖分隔，常用图标保持 `--hit` 点击区，页脚信息分行。桌面密集控件最小 `--dense-hit`，触控端用 `--hit`。
- **全局快捷入口（`Ctrl+K` 查找层）**：顶栏搜索、页面搜索框和快捷键打开同一查找层。输入与关闭在首行，次行依次为 **全文搜索 ／ 我的收藏 ／ 阅读历史 ／ 我的学习** 四个无灰框底线 Tab，其后是结果数、列表与浏览器本地保存提示。全文搜索覆盖笔记（精确到章节）、技术词典（`/glossary#<id>`）、速查手册（`/cheatsheets/<id>`）、开发短记（`/devlog/<id>`）、项目、开源仓库、推荐和年度目标；切换到「我的学习」Tab 可直接查看本机统计并直达 **学习进度（`/study#progress`）、划线批注（`/study#highlights`）、待复习（`/study#review`）、数据备份（`/study#backup`）**。
- 浮层宽不超过 `--finder-max`，两侧至少 `--s3`，高不超过 `--overlay-max`。背景遮罩 `--scrim`，只有结果列表纵向滚动。细轨宽 `--rail-size`，透明轨道、`--rail-color` 滑块，悬停 `--rail-hot`。窄屏允许标题换行，先收起键位提示。关闭后焦点回触发控件。

## 02　首页 `/`

阅读顺序为：**首屏身份与全局搜索 → 笔记分类 → 今日复习 → 文章精选/最新与实战项目并排 → 开源代码与交互实验双导览**。桌面文章和项目并排，窄屏按此顺序落下。

1. **首屏**　保留主句和「我是 Aurora，写 Java 后端，也在做 AI 面试助手『知链睿答』」的介绍。搜索框宽至 `--search-max`、高 `--search-height`。下一行主次行动按钮明确分层：「读文章」为实底主色按钮（`--blue` / `--on-blue`），「看作品」为纸面细框次按钮。下方「选读 / 继续阅读」采用白纸细框胶囊条（`--paper` + `--border`），有未完成记录显示「继续阅读」与短标题、节号，否则展示选读问题。
2. **分类**　标题「笔记分类」与全部篇数链接同排。四个等宽入口按 `--shelf-columns` 排列，悬停时仅做边框主色与极浅 `--pale` 提亮，无独立彩底和角标。
3. **今日复习 `#today-review`**　独立纸面细框区块，实时同步本地待复习清单（展示前 3 项，支持一键「完成复习」并联动 `/study#review`）；首次访问无待复习记录时展示 2 篇高频核心笔记推荐并支持一键「加入待复习」，保证首访不空窗且 CLS = 0。
4. **文章与实战项目**　主区按 `--home-columns` 分栏。左栏标题右侧使用无灰框文字 Tab 切换「精选／最新」（悬停仅变主色，当前项加底线）；右栏纵列实战项目。底部双入口横行分别通往「开源代码 `/opensource`」与「交互实验 `/labs`」。

| 视口 | 搜索与分类 | 列表与项目 |
| --- | --- | --- |
| >1010px | 搜索靠左，分类四列 | 文章与项目按 5∶3 |
| 801–1010px | 分类按原序两列两行 | 两栏按 7∶5，项目图让位给标题 |
| ≤800px | 搜索保留，分类两列。首屏图退至右侧，不穿过文字 | 文章整行在前，项目两张并列在后。标题与切换组宽度不足时整组移到下一行 |
| ≤600px | 显示完整首页搜索框，满可用宽度，隐藏快捷键。双入口同排，选读另行。分类两列，图缩小放到标题上方，≤375px 改一列、图回右侧 | 书签占独立末列，元数据可折行。两项目改纵排，技术栈按分隔符换行，开源说明与链接上下排 |

## 03　技术笔记（全部文章 · 学习路线 · 技术专题 · 速查手册 · 技术词典）

五栏共用返回入口、一级标题「技术笔记」与无灰框底线二级导航：**全部文章（`/notes`）／学习路线（`/paths`）／技术专题（`/series`）／速查手册（`/cheatsheets`）／技术词典（`/glossary`）**，同时保留 `/tags` 标签索引路由供直达。栏目与下一个内容组间隔 `--s6`。

### 全部文章 `/notes` 与 `/notes/category/<dir>`

1. 栏目下方先放全局搜索入口，沿用首页控件高度，宽度填满本栏。它打开全站查找，列表范围由下面两组控件决定。
2. 分类使用 `.filter` 水平底线风格，按「全部、Java 后端、AI 应用、数据库与缓存、开发工具」排列，每项文字紧跟无括号 `<small>` 计数，当前项加 `.picked` 蓝线，悬停无灰底框。
3. 有进度且尚未完成时，在分类下方放一条「上次读到 · 文章 / 章节」，整行可点，淡底、内距 `--s3`，无记录直接收起。
4. 紧邻列表放「全部文章／未读完／已读」`.study-options` 分段控件，下接文章行。

### 技术专题 `/series`、速查手册 `/cheatsheets` 与技术词典 `/glossary`

- **技术专题 `/series` 与 `/series/<id>`**：围绕特定工程主题按 `seriesOrder` 串联文章，卡片展示序号、短标题与难度标识，详情页同步显示本机已读进度。
- **速查手册 `/cheatsheets` 与 `/cheatsheets/<id>`**：独立 Markdown 集合，详情页采用清爽命令/表格排版并关联相关技术笔记，接入全文搜索。
- **技术词典 `/glossary`**：顶部采用与「全部文章」完全同构的 `.filter` 分类筛选栏（无括号 `<small>` 计数、无灰底框、当前项底部蓝线）与实时关键词过滤框；每个词条包含术语、全称、领域标签、释义、左蓝线「工程直觉」及直达笔记链接。

### 个人学习中心 `/study`

集中管理本地学习记录（无需账号与后端）：顶部四项 KPI → 近 365 天阅读足迹热力图 → 继续阅读与学习路线完成度（`#progress`）→ 四 Tab 记录管理（我的收藏 / 阅读历史 / 划线批注 `#highlights` / 待复习 `#review`，均采用无灰框底线 Tab）→ 本地 JSON 导入导出与失效清理（`#backup`），支持 URL Hash 自动切 Tab 定位。

**≤800px** 搜索独占一行，分类按完整项自动折行，行距 `--s2`。续读条与状态组各自独占一行，章节可另起行。**≤600px** 取消搜索键位，分类按内容宽度左对齐且计数不拆分。续读短标题与章节上下排，箭头靠末端，状态组三等分。禁止把两组筛选塞进同一条横向滚动带。

### `#paths`

搜索使用顶栏入口。栏目下直接进入四条路线，保留原生互斥展开结构。此页没有笔记索引的页内搜索框、分类筛选、续读条和阅读状态筛选。续读线索由路线内部的「下一篇」承担。

- 顺序为准备 Java 面试、给应用接入知识库、排查慢查询和缓存问题、搭好开发环境。优先恢复上次导航带回的路线，否则展开首条。
- 摘要左侧为小图、目标和说明，右侧为完成数 / 主线总数与状态。展开后每行依次为序号、短标题、下一篇或阅读状态。有选读时独立折叠在末尾，选读不并入主线分母。
- **≤800px** 摘要说明可换行，计数靠右，课程序号对齐。**≤600px** 计数与状态移到说明下方，收起装饰图，保留折叠指示。长标题行让状态落在标题下方，序号仍在左。

## 04　阅读页 `#read/<id>`

### 版心和收敛

| 视口 | 左侧文章目录 | 中间正文 | 右侧页内目录 |
| --- | --- | --- | --- |
| >1200px | `--reading-left` | 容器取 `--reading-fluid` 与 `--reading-max` 较小值，两道 `--reading-gap`，余量全给正文 | `--reading-right` |
| 1011–1200px | 194px | 容器 94%，两道间隔各 2.5% | 170px |
| 801–1010px | 收起，保留正文上方返回路径 | 只有一道 4% 间隔 | 158px，可折行 |
| ≤800px | 收起 | 单栏，左右各 `--gutter` | 转成顶栏下方吸附的折叠目录条 |
| ≤600px | 同上 | 单栏，缩减页边距与章间距，正文偏好保持 | 目录条优先显示章节定位与开合按钮，展开列表独立滚动 |

三栏外框在 1920px 视口为 1560px（`--reading-max`），左右分别 248px 和 224px，扣除两道 3.5% 间隔后中栏上限为 979px（`--reading-center-max`）。阅读容器 `.reading` 独立设置 `margin-inline: auto` 居中，**禁止混用 `.wrap`（1220px）**，否则会把三栏总宽锁死在 1220px 并使 Aa 宽度档位失效。正文取中栏、该上限和 `--reader-width` 三者最小值，缩窄后居中。段落、列表、标题、表格及代码共用这条右边界，移除段落独有的字符数上限。`--prose-max` 只用于项目叙述与信件。沉浸模式隐藏双栏，正文上限改用 `--immersive-max`（830px），保留用户选定的更窄宽度。

- **左栏**　「全部文章」→ 当前分类 → 同类文章短标题。现有树只有分类与文章两层，同类文章为平级链接。当前项淡底加左短线，其余项仅悬停变浅。两侧目录在顶栏下固定，过长时自身滚动，滚至边缘可继续滚页面。
- **右栏**　「本文目录」与阅读进度百分比同排，下方以细线与目录树分隔。目录树左侧为连续细竖线导轨（`--line`），条目无底色填充；当前章直接在导轨上叠加 `--indicator` 宽的主色竖线并以半粗主色标出，二级标题表示章，三级标题缩进 `--toc-indent`，当前子节仅以主色文字高亮。展开按钮使用轻量旋转箭头图标并与跳转文字分开，只有含子节的章节显示开合指示。依据 Aa 展开当前章或全部，手动折叠保留到章节切换。达到九个二级标题才显示现有章节搜索。导轨末尾下方保留「返回顶部」。小屏条高 `--toc-height`，展开高度至 `--toc-max`，复用同一细竖线目录树，跳转后收起。锚点上方预留顶栏、可见目录条和 `--s4`，标题完整露出。
- **中栏首屏（极简四段式硬性约定）**　严格按「路径行（左面包屑、右配图计数）→ 文章主标题与副标题 → 纯净作者元信息与工具栏 → 细底线 → 正文第一章」顺序排布，左右边缘严格两端对齐。署名、发布日期 `YYYY-MM-DD`、修订日期、难度、环境与约读分钟统一以纯文本和单色小图标平排在左侧，**禁止在作者行中插入彩色底胶囊块**；Aa、沉浸、收藏、生成分享卡片、复制文章链接靠右。**文章标签（`.note-tags`）统一沉底放置在正文末尾（知识关联之前），禁止插在细底线与正文第一章之间打断阅读开篇**。选中正文段落 6–260 字时浮现轻量「划线 / 批注 / 生成金句卡」浮动栏。≤800px 空间不足时工具整组换行，≤600px 固定为信息行和操作行，≤520px 收紧组间距，保留触控面积。顶栏下的阅读进度仅用一条 `--indicator` 主色线。
- **章节与结尾**　主标题启用 `text-wrap: balance` 与紧凑字距，正文启用 `text-wrap: pretty`；章节之间**纯靠 `--chapter-gap` 留白分隔，不加虚线或装饰分隔符**。行内代码增加柔和细边框与左右留白，引用块采用轻纸感底色。文末依次展示：**文章标签**（无 `#` 前缀）→ **双向链接与知识关联**（关联项目、所属专题、所属学习路线、反向引用笔记、相关使用指南、相关开发短记、配套开源仓库）→ 标记已读 / 加入待复习与许可 → **文章纠错与反馈**（`发现错误或有更好的解释？ · 提交纠错 / 联系作者`，弹窗自动定位当前章节锚点，公开仓库 `PROFILE.repo` 启用 GitHub Issue 草稿，私有仓库提供复制反馈与邮件联系）→ 上一篇 / 下一篇 → 推荐阅读。打印模式下自动隐藏导航、工具栏、标签、知识关联与纠错区。

### Markdown 与媒体

| 内容 | 统一呈现 | 窄屏与交互 |
| --- | --- | --- |
| 段落、列表、引用 | 段间 `--reader-gap`，相邻块仅取一次间距。列表缩进 `--s6`，项间 `--s2`。引用用中性左线、左内距 `--s4`，不加装饰引号 | 长链接可断行，层级靠缩进和原始编号，不能强制整段等宽 |
| 行内代码 | `--code-ink` 配 `--code-paper`，左右 `--s1` 内距，无描边 | 超长路径可断行，不撑开正文 |
| 代码块 | `--code-paper` 底、`--code-line` 细边，头部与代码用细线隔开。左放语言标签及已有文件名，右放「自动换行」「复制代码」与现有全屏操作。代码内距 `--s4` | ≤800px 文件名可独占一行，≤600px 内距 `--s3`，工具组整体换行。默认保留缩进并横滚，开启换行后按可用宽度折行。复制取完整源代码，不带行号和控件 |
| 高亮与长示例 | 关键字、函数用 `--keyword`、`--function`，标识符、字面量、注释各用同名语义变量。重点行淡底，增删行保留正负号 | 超过 28 行时折叠至 `--code-preview`，保留展开 / 收起，切换代码组只改当前示例。复制按钮宽度固定为 `--code-copy-width` |
| Callout 与旁注 | NOTE、TIP、IMPORTANT、WARNING、CAUTION 用对应的中文标题与单色提示图标，标题加粗，正文跟随 Aa。统一浅底和 `--indicator` 左线，内距 `--s4`，高优先级靠明确警告文字和字重 | ≤600px 内距 `--s3`。旁注随正文流排，避免侵入页内目录 |
| 表格 | 表头中性浅底加半粗，行间细线，单元格上下 `--s2`、左右 `--s3`。文字左齐，数值右齐，允许描述列换行 | ≤800px 先换行，再由表格外层横向滚动。≤600px 单元格左右 `--s2`，保留表头和对应列 |
| 图片与图表 | 原图等比，最大宽 `--diagram-max`、高 `--image-max`，小图不放大。预留原始比例，正文只呈现图片。保留原有查看器和按需渲染的图表 | 不重复图号、文件名和下载底栏。查看器工具留在查看层。宽图及流程图允许局部横移 |

代码、表格、流程图只限制横轴溢出，纵向 `overscroll-behavior-y: auto`，滚轮和触摸上下滑动继续带动页面。避免在文章内部套固定高度的纵向滚动框。按章节链接临时查阅时，保留「从这里继续读」与原进度的区别，避免一次跳转覆盖原来的阅读位置。

### Aa 阅读偏好

沿用作者栏 `#aa` 与原生 `#preferences` 浮层。优先在按钮下方右对齐，空间不足沿按钮左侧展开并约束在视口内。宽至 `--panel-max`，边距至少 `--s3`，高度至 `--overlay-max`，内部可滚。纸面、细边框、面板圆角，无发光和大面积遮罩。标题与关闭同排，各组间 `--s4`、标签到选项 `--s2`，选项等宽，选中态有边界、字重和按下语义。

| 顺序 | 选项与映射 | 默认 |
| --- | --- | --- |
| 字体大小 | 减号、当前 px 值、加号。`--reader-size-min` 至 `--reader-size-max`，每次 `--reader-size-step`，到界禁用 | 18px |
| 书籍目录 | 展开当前章 / 全部展开 | 展开当前章 |
| 正文字体 | 无衬线 / 宋体 / MiSans，依次对应 `--body-face`、`--reader-serif`、`--reader-misans` | 无衬线（Noto Sans SC） |
| 行间距 | 紧凑 / 标准 / 宽松，对应 `--leading-tight`、`--leading-normal`、`--leading-loose` | 标准 |
| 段间距 | 0.75× / 1× / 1.25× / 1.5×，对应 `--paragraph-xs` 至 `--paragraph-lg` | 1× |
| 阅读宽度 | 舒适 / 标准 / 全宽，取 `--reader-comfort`、`--reader-standard`、`--reader-full` | 全宽 |
| 阅读背景 | 纯白 / 暖白 / 深色。显式选纯白时使用浅色组的 `--paper` 与文字色，另两项见文末 | 未指定时跟随站点 |
| 链接颜色 | 保留现有「微信蓝 / 跟随主题」选择。前者取浅色主蓝，深纸张换成同色系可读值，后者取当前作用域主色。两者同色时，前者加粗下划线至 `--indicator`，后者用 `--rule` | 跟随主题 |

底部「恢复默认设置」为文字按钮。更改即时预览并沿用本地保存，重置仅影响阅读偏好。支持关闭、外点与 Esc。≤800px 以视口边缘为硬边界，≤600px 宽取面板上限和视口扣除双侧边距的较小值。窄到字号或标签放不下时，段间距四项排成两行两列，数值单位保持完整。

## 05　实战项目（项目手记 · 开源项目 · 开发短记 · 交互实验）

`/projects`、`/opensource`、`/devlog`、`/labs` 共用「实战项目」标题和无灰框底线二级导航：**项目手记 ／ 开源项目 ／ 开发短记 ／ 交互实验**。≤800px 保持同排，≤600px 按完整名称折行。

- **交互实验 `/labs`**：纯原生 TypeScript + CSS 实现的**钢笔版画卡牌左右翻滚舞台**（RAG 文档切分与重叠窗口模拟器、Redis 延迟双删并发时序推演器、同步等待 vs SSE 流式延迟对比器）。顶部三张图卡导航与大卡主舞台均配套专属 `128×128` 钢笔版画排线插图（`lab-rag.svg`、`lab-redis.svg`、`lab-sse.svg`）及 35° 斜排线顶带，支持顶部图卡点击、左右翻页按钮、横向 `scroll-snap` 滑动、键盘 `←/→` 切换与 `#lab-*` 锚点直达；模式切换统一使用 `.study-options` 分段控件，步进按钮使用 `.study-op`。

### 项目手记 `#projects` 与详情 `#project/<id>`

索引沿用首页两条项目内容和顺序，通栏纵排。文字在左，插图在右，项目名为二级标题。详情保留返回项目入口，首行项目名、类型与插图，接着按工程问题、处理过程、交互示例、补充记录、技术栈、相关笔记、相邻项目排列。叙述段落最大 `--prose-max`，图表和演示使用详情全部宽度。

- **知链睿答 `#project/interview`**　先交代为什么要把任务交给后台，再排接口响应时间对比。同步约 15 秒、异步提交 200 毫秒的标签、横条和数值对齐，注明后台报告仍在生成。接着解释每批最多十条的向量化处理和文档切分链接。演示沿用「模拟面试／追问思路」，按提问、回答或追问、对应笔记的顺序阅读。
- **UniAuth `#project/auth`**　先写撤权时的缓存问题，用定义列表依次展示更新 MySQL、清除 Redis、延迟再删。接着展示「管理员／访客」权限对比，权限状态始终有文字。演示后保留操作日志与异步写入的说明。
- **演示区**　标题和「交互示例」说明置于框外。框内纸色、细边、`--radius-block`、`--s5` 内距。工具行左侧是示例名，右侧是两项切换，正文以细线隔开。切换只刷新内容区，焦点留在按钮，保留现有动态播报。避免聊天气泡堆叠、深紫蓝渐变和模拟控制台装饰。
- **≤800px** 叙述与演示同一左边线，测时数字保留单位，技术栈自然折行。**≤600px** 缩小首图，演示内距 `--s3`，工具行改上下排，双选项等宽。耗时条可移到标签和数字下面。权限矩阵收起标识列，改由原有「查看权限标识」展开，保留资源、操作与权限结果。

### 开源项目 `#opensource` 与开发短记 `#devlog`

开源页按 `sourceNotes` 现有顺序列出四组仓库与笔记。每行按 `--repo-columns` 排列，左侧名称和 GitHub 仓库地址，右侧简介和站内笔记。外链保留方向图标，站内链接沿用文字入口。≤800px 缩紧列距至 `--s4`，≤680px 改为名称 → 仓库 → 简介 → 笔记的单列，≤600px 允许仓库路径在斜线处折行。

短记读取 `content.js` 中的 `devlogs` 结构化数据，按时间倒序展示，并提供「全部 / AI 工程 / Java 与缓存 / 前端与工具」标签筛选与全局搜索命中。每则按日期、主题标签、来源小字、问题标题、现象与原因、处理方式、相关知识点链接排列。一栏到底，记录间用 `--s8` 和细线分隔。≤800px 保持单列，≤600px 间隔缩至 `--s6`，链接可折行。

### 精选推荐 `#picks` 与使用分享 `#picks/<id>`

数据来自 `content.js` 中的 `picksData`，支持分类筛选（全部 / AI编程 / 效率开发）与年份筛选（全部年份 / 按年倒序分组，如 2026、2025），并接入全局搜索。

- **卡片结构**　桌面双列网格（≤800px 改单列），每张卡片分为顶部轻量矢量应用窗口预览、中部三栏头（左侧 48 px 圆角图标、中间可点击「名称 ↗」直达官网并附副标题、右侧「使用分享 ↗」描边按钮进入对应站内教程或 `#picks/<id>` 指南页）、底部 2–3 行真实使用评价。
- **使用分享页 `#picks/<id>`**　为尚未单独成篇的工具提供结构化上手指南：返回入口、工具名片与「直达官网」按钮、窗口预览、导语、分步骤实践说明、实践提示，以及关联实战项目、开源仓库与技术笔记。

## 06　关于 `/about`、目前工作 `/now`、年度目标 `/goals` 与更新记录 `/changelog`

四页共用无灰框底线二级导航：**关于 Aurora ／ 目前工作 ／ 年度目标 ／ 更新记录**，外框 `--letter-max`，段落不超过 `--prose-max`。

- **更新记录 `/changelog`**：按版本号与日期倒序呈现时间线清单（左侧等宽版本号与日期、右侧更新摘要、要点列表与站内体验入口），移动端自动折叠为单列。

- **关于 `#about`**：保持第一人称书信排版，依次为问候、课程设计、知链睿答与面试笔记入口，正文后留 `--s6` 排 Aurora 签名与咖啡插图（`--signature-art`），再留 `--s8` 排原句「祝生命一万次暴雨，一万次蝴蝶陨落，一万次山青崛起。」。其后增设「常用工具与技术栈」（4 组定义列表，数据来自 `toolbox`）与「联系与名片」（GitHub、一键复制联系邮箱 `auroral.life@outlook.com`、微信二维码弹窗 `assets/wechat-qr.webp` 与 `#now` 入口），末尾保留「翻看技术笔记 / 读项目手记」。
- **目前工作 `#now`**：数据来自 `nowData`，依次展示更新月份与近期状态、「正在聚焦」事项与站内入口、「近期阅读与研究」，末尾提供「查看年度目标 / 翻看开发短记」。
- **年度目标 `#goals`**：数据来自 `goalsData`，展示年度标题、更新日期、可点击交互的状态筛选标签（全部 / 进行中 / 计划中 / 已完成，保留原序号 `01`–`04` 与屏幕阅读器状态播报）以及带序号、分类、状态标签、详细说明与站内入口的目标清单，并接入全局搜索。
- **≤800px** 信件占满可用栏，联系名片三卡改单列，聚焦项与双入口按原序上下排。**≤600px** 两侧跟随 `--gutter`，签名图缩至 `--s12`，工具栈分组标题与明细、目标序号与正文上下排，引言与入口前间距各为 `--s6`。引言按语义自然换行，不强制单行居中。

## 07　改版验收

- 在 1920、1200、1011 / 1010、801 / 800、601 / 600、390、320px 检查导航对齐、网格切换和长标题。页面无整体横向滚动，200% 文字缩放下按钮、元数据与正文不互相遮挡。
- 首页验证有无进度两种首屏、精选与最新、书签独立点击。笔记页验证分类与阅读状态组合、空列表及重置，路线页检查主线与选读计数。
- 用 `#read/agent-skills/3` 验证在代码上双向滚动、换行和复制。用 `#read/rag-basics/9` 验证深链、目录筛选和继续阅读。逐档检查 Aa 宽度、最小和最大字号、刷新与重置。全宽时段落与代码块的右边界一致。
- 用键盘完成查找、关闭、切换路线、操作 Aa、复制章节链接与项目示例切换。焦点可见，触摸无需依赖悬停。普通文字对背景对比度目标至少 4.5∶1，交互边界、焦点和大字至少 3∶1。
- 沿用现有内容按需加载，字体只取实际使用的字重和分片。图像预留宽高，首屏外媒体延后加载。星云仅在首页可见且允许动效时运行。切换路由后不留后台绘制。滚动期间避免反复测量全部标题或重建正文。

## 08　已确认的实现约定

- 首页保留可暂停、可拖动的淡蓝粒子星云。桌面视觉区目标高度 280–360px，星云位于右侧 42% 内。≤800px 减少粒子开销，≤600px 不初始化画布，隐藏动效工具。内容放大时由文字自然撑开，搜索和续读始终可见。
- 保留站点浅深切换与纯白、暖白、深色阅读纸张。站点默认浅色，`body.night` 控制全局。未选纸张时阅读区继承站点，手动选纸张只覆盖阅读区域，切换站点不清空已选纸张。恢复默认设置后重新跟随。
- 标题采用本地 `--display` 无衬线。Aa 只替换阅读正文，导航、标题和代码字族各自独立。
- 全站采用 Astro 5 静态多页架构与三层原生 CSS：`src/styles/style.css`（变量、字体、外壳、无灰框文本按钮规范与共用组件）、`src/styles/pages.css`（首页、笔记索引、词典、路线、专题、学习中心、项目、交互实验、推荐、关于与更新记录）和 `src/styles/reader.css`（阅读版心、Markdown、Aa 偏好、纠错弹窗与打印规则）。在 `PostLayout.astro` 中必须**先导入 `BaseLayout.astro` 再导入 `reader.css`**，确保构建后的样式表严格按 `style.css → pages.css → reader.css` 层叠；阅读容器仅使用 `.reading` 独立居中，禁止叠加 `.wrap`。所有站内链接统一经 `withBase()` 适配部署前缀，新增样式归回对应层级，禁止通过额外样式表打补丁。

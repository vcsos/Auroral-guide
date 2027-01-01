# Aurora · 生存与认知（Astro 正式工程规范）

## 唯一视觉与交互依据
- 所有颜色、字阶（rem）、间距、断点、圆角、阴影与组件行为必须严格遵循本仓库 `DESIGN.md` 与参考原型 `E:\Aurora-guide\design-v4`。
- 禁止重新发明视觉风格、配色、字体搭配或页面结构；目标是 1:1 还原 `design-v4` 并升级为可长期维护的 Astro 静态工程。
- **特色插图铁律**：新增分类、项目或模块主题图标（`public/assets/icons/<id>.svg`）必须严格遵循 `DESIGN.md` 中的「特色钢笔版画插图规范（Object Art）」（`128×128` 透明画布、`#152134 / #fff / #EDF3F8 / #235DA3` 四色、`35°` 斜排线 `<pattern id="h">`、`stroke-width="3.1"` 圆头线稿与 `stroke="#fff"` 护边），确保深色反色滤镜下观感一致。
- **正文图片居中铁律**：全站文章与正文中的全部图片（技术笔记 `.plate`/`.illustration`/`.chapter img`、实战项目 `.case-markdown img`、开发短记 `.til-body img`、速查手册 `.cheatsheet-body img` 与独立单页 `.letter-body img`）统一水平居中展示（`width: auto; max-width: 100%; margin-inline: auto` + `.plate` Flex 居中），小图不拉伸且始终居中，后续新增内容与样式必须遵守。

## 技术栈红线
1. **样式**：直接沿用 `src/styles/style.css`、`src/styles/pages.css`、`src/styles/reader.css` 三层原生 CSS，禁止引入 Tailwind CSS、Sass 或任何第三方 UI 组件库。`reader.css` 仅在文章阅读布局 `PostLayout.astro` 中引入。
2. **脚本**：交互层使用原生 TypeScript 模块按需加载，禁止引入 React / Vue / Svelte 运行时。
3. **字体**：保持全站 100% 自托管本地字体：通过 `@fontsource-variable/noto-sans-sc`（全站默认无衬线）与 `@fontsource-variable/noto-serif-sc`（阅读器通过 Vite `?url` 仅在切换宋体时按需懒加载）由 Astro 打包为带内容哈希的 `/_astro/*.woff2` 全字库 `unicode-range` 分片，代码沿用本地 `public/assets/fonts/jetbrains-mono.woff2`。禁止接入 Google Fonts 或任何外部字体 CDN；无需 Python 切字脚本。
4. **路由与部署**：使用 Astro 7 Content Layer API（`src/content.config.ts`），标准 MPA 路由（不启用 `<ClientRouter />`，在 `BaseLayout.astro` 中通过原生 `<script type="speculationrules">` 提供温和悬停预渲染），生产域名配置在 `astro.config.mjs` 的 `site: 'https://aauroral.cn'`（供 Canonical / OG 封面 / Sitemap / RSS / JSON-LD 生成），所有站内路径与 `srcset` 统一通过 `withBase()` 适配根路径与子路径。`src/data/site.ts` 仅保留跨页全局配置（`SHELVES` / `TRACKS` / `SERIES` / `PROFILE`），所有内容数据归属 `src/content/*`。云服务器发布须使用非特权专用账户 `aurora-deploy` 与独立密钥经 `scripts/deploy-server.ps1` 增量原子发布；严禁将服务器 IP、SSH 私钥、TLS 证书私钥、`.env.deploy` 或交接文档提交到 Git。
5. **存储与无障碍**：复用原 `localStorage` 键名（`a2-night` / `a2-bookmarks` / `a2-reading` / `a2-done` / `a2-reader` / `a2-paused` / `a2-savedAt`）；保持 WCAG AA 对比度、移动端 44px 触控热区、单次 Esc 关闭弹窗并还原焦点、深色首屏零闪白（`<script is:inline>`）。
6. **禁止修改参考目录**：只读写当前 Astro 工程目录 `E:\AIAuroral-guide`，禁止修改 `E:\Aurora-guide\design-v4`。

## 日常命令与验收标准
- `npm run lint`：运行 Biome 2 静态代码检查（`src` / `scripts` / `tests`）
- `npm run search:index`：生成构建期全文检索索引 `public/search-index.json`
- `npm run check`：运行 `astro sync && astro check` 类型检查
- `npm run build`：执行源审计、搜索索引生成与 `astro build`（含 1200×630 OG 封面、800w 响应式 WebP 与产物完整性审计）
- `npm test`：运行全部自动化单元与集成回归测试
- `npm run audit`：只读核验源文件、站内链接、托管/响应式图片、搜索索引与 `dist/` 产物
- `node scripts/check-secrets.mjs`：校验仓库及暂存区未泄漏任何密钥、证书或个人部署配置

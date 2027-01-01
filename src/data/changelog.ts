/*
 * 数据源说明：更新记录正式数据源已迁移至 `src/content/changelog/*.md`（支持 Obsidian 一键导入）。
 * 本文件仅保留作为旧单元测试参考，日常新增版本记录请直接编辑 `src/content/changelog/`。
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  highlights: string[];
  link?: string;
  label?: string;
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: 'v4.5',
    date: '2027-01-01',
    title: '站点信息架构重组、交互实验、技术词典与阅读体验精修',
    summary: '围绕“读、学、练、查”重构五栏导航与全局快捷入口，重点优化首页与文章阅读页的排版层级和微交互。',
    highlights: [
      '首页新增「今日复习」模块，与个人学习中心的待复习清单实时联动，支持一键完成复习。',
      '技术笔记二级导航升级为：全部文章 · 学习路线 · 技术专题 · 速查手册 · 技术词典，新增 `/glossary` 词典页。',
      '实战项目新增 `/labs` 交互实验页，提供 RAG 文档切分模拟、Redis 延迟双删时序推演与 SSE 流式对比器。',
      '关于栏目新增 `/changelog` 更新记录；顶栏与 Ctrl+K 弹窗接入「我的学习」四大快捷子入口。',
    ],
    link: '/labs',
    label: '体验交互实验',
  },
  {
    version: 'v4.4',
    date: '2027-01-01',
    title: '四大 Markdown 内容集合迁移、Obsidian 导入扩展与文章纠错',
    summary: '将开发短记（TIL）、实战项目与速查表迁移为独立 Markdown 内容集合，并上线 MDN 风格文章纠错反馈。',
    highlights: [
      '建立 `src/content/{notes,devlogs,projects,cheatsheets}/` 四大内容集合，新增短记详情页与速查表。',
      '扩展 Obsidian 一键导入器，支持 `--type devlog|cheatsheet|project` 与专题/标签/难度参数。',
      '每篇文章底部新增「提交纠错 / 联系作者」，自动预填章节锚点与反馈草稿，兼容公开与私有仓库模式。',
    ],
    link: '/cheatsheets',
    label: '查看速查手册',
  },
  {
    version: 'v4.3',
    date: '2027-01-01',
    title: '个人学习中心 `/study` 与文章专题、标签体系',
    summary: '在不依赖后端与账号的前提下，将零散的阅读进度、划线批注与复习流程整合为本地学习中心。',
    highlights: [
      '新增 `/study` 页面与近 365 天阅读足迹热力图，集中管理继续阅读、收藏、划线批注、待复习与 JSON 备份。',
      '上线技术专题 `/series` 与标签索引 `/tags`，支持 `series`、`seriesOrder`、`tags`、`difficulty` 元数据。',
    ],
    link: '/study',
    label: '进入我的学习',
  },
  {
    version: 'v4.2',
    date: '2026-12-31',
    title: '文章双向链接与知识关联图谱',
    summary: '在构建期自动解析全站文章引用、学习路线、项目手记、开发短记、工具指南与开源仓库关联。',
    highlights: [
      '每篇阅读页底部自动呈现反向引用笔记、所属学习路线位置与相关实战项目。',
      '严格隔离草稿文章，确保任何未发布内容与草稿图片不泄漏至构建产物和关联图谱。',
    ],
    link: '/notes/rag-basics',
    label: '查看知识关联示例',
  },
  {
    version: 'v4.1',
    date: '2026-12-31',
    title: 'Astro 5 静态迁移、发布前自动审计与本地字体增量分片',
    summary: '完成从静态原型到 Astro 5 多页架构的迁移，实现 100% 离线字体加载与发布前全链路自动检查。',
    highlights: [
      '中文字体子集化并锁定增量分片，首页字体资源压至 97.9 KB，CLS 控制在 0.00005 以内。',
      '建立 `npm run audit` 发布前审计脚本，覆盖源文件、锚点、托管 WebP、搜索索引与子路径部署。',
    ],
    link: '/devlog/font-subset-compression',
    label: '阅读字体优化短记',
  },
];

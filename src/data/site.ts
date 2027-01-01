/**
 * 站点全局配置（唯一真相来源）。
 * 全站 9 类内容均由 `src/content/{notes,devlogs,projects,cheatsheets,glossary,changelog,picks,opensource,pages}/`
 * 独立 Markdown 内容集合驱动；本文件仅保留跨页面共享的结构定义与全局配置（分类、路线、专题、作者资料）。
 */
export type ShelfId = 'java' | 'ai' | 'database' | 'tools';

export interface Shelf {
  id: ShelfId;
  title: string;
  hint: string;
}

export interface ProjectItem {
  id: 'interview' | 'auth';
  title: string;
  type: string;
  stack: string;
  question: string;
  posts: string[];
  intro: string;
  steps: string[];
  detail: string;
  footStack: string;
}

export interface TrackItem {
  id: ShelfId;
  title: string;
  goal: string;
  desc: string;
  ids: string[];
  optional: string[];
}

export interface SeriesItem {
  id: string;
  title: string;
  description: string;
  dir?: ShelfId;
}

export interface DevlogItem {
  date: string;
  tag: string;
  source: string;
  title: string;
  issue: string;
  fix: string;
  link: string;
  label: string;
}

export interface PickGuide {
  lead: string;
  steps: { title: string; body: string }[];
  tips: string;
  related?: string[];
  project?: 'interview' | 'auth';
  repo?: string;
}

export interface PickItem {
  id: string;
  name: string;
  subtitle: string;
  category: 'AI编程' | '效率开发';
  year: number;
  url: string;
  summary: string;
  shareHref: string;
  guide?: PickGuide;
}

export interface GoalEntry {
  tag: string;
  status: '进行中' | '计划中' | '已完成';
  title: string;
  detail: string;
  link: string;
  label: string;
}

export const SHELVES: Shelf[] = [
  { id: 'java', title: 'Java 后端', hint: '并发 · 集合 · JVM' },
  { id: 'ai', title: 'AI 应用', hint: 'RAG · Agent · LLM' },
  { id: 'database', title: '数据库与缓存', hint: 'MySQL · Redis' },
  { id: 'tools', title: '开发工具', hint: 'Git · IDEA · Maven' },
];

export const TRACKS: TrackItem[] = [
  {
    id: 'java',
    title: 'Java 后端',
    goal: '准备 Java 面试',
    desc: '从语言与容器开始，再学习并发和虚拟机。',
    ids: ['java-basic-questions-01', 'java-collection-questions-01', 'java-concurrency', 'jvm-questions-01'],
    optional: ['java-concurrent-questions-01'],
  },
  {
    id: 'ai',
    title: 'AI 应用开发',
    goal: '给应用接入知识库',
    desc: '从提示词到检索增强，最后串联智能体工作流。',
    ids: ['prompt-engineering', 'rag-basics', 'agent-basics', 'workflow', 'memory'],
    optional: ['agent-skills', 'sse-websocket'],
  },
  {
    id: 'database',
    title: '数据存储',
    goal: '排查慢查询和缓存问题',
    desc: '对照 MySQL 与 Redis 的应用场景，通过面试题复习。',
    ids: ['mysql-core', 'mysql-questions-01', 'redis-core', 'redis-questions-01'],
    optional: [],
  },
  {
    id: 'tools',
    title: '工程工具',
    goal: '搭好开发环境',
    desc: '管理代码、配置开发环境、组织项目构建。',
    ids: ['git', 'idea-plugins', 'maven'],
    optional: ['claude-md', 'network-analysis', 'spec-coding'],
  },
];

export const SERIES: SeriesItem[] = [
  {
    id: 'rag-and-agent',
    title: '从零理解 RAG 与 Agent',
    description: '围绕提示词工程、文档切分与检索增强、智能体架构、工作流编排与记忆分层，系统梳理 AI 应用的核心链路。',
    dir: 'ai',
  },
  {
    id: 'java-interview-core',
    title: 'Java 核心与面试精讲',
    description: '从语言基础、集合框架到并发锁机制与 JVM 原理，围绕高频工程问题与面试考点成体系拆解。',
    dir: 'java',
  },
  {
    id: 'mysql-and-redis',
    title: 'MySQL 与 Redis 原理及实战',
    description: '串联索引事务、慢查询排查与缓存三大问题、多级缓存和一致性方案，打通数据存储核心脉络。',
    dir: 'database',
  },
  {
    id: 'ai-coding-workflow',
    title: 'Claude Code 与 AI 工程化实践',
    description: '记录 CLAUDE.md、Spec Coding 规范驱动研发与真实项目协作的完整工程方法。',
    dir: 'ai',
  },
];

export const PROFILE = {
  email: 'auroral.life@outlook.com',
  brandTag: 'github.com/vcsos',
  github: 'https://github.com/vcsos',
  githubHandle: 'vcsos',
  // 博客源码仓库（公开）：用于文章底部「提交纠错」弹窗自动生成 GitHub Issue 草稿链接
  repo: 'vcsos/Auroral-guide',
  wechatQr: '/assets/wechat-qr.webp',
  wechatHint: '扫码加微信，欢迎备注来源（如：Aurora 博客 / 技术交流）。',
};

export function shelfById(id: string): Shelf | undefined {
  return SHELVES.find(s => s.id === id);
}

export function seriesById(id: string): SeriesItem | undefined {
  return SERIES.find(s => s.id === id);
}

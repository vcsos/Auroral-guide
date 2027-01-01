/**
 * 站点全局配置（SHELVES、TRACKS、SERIES、PROFILE 为当前唯一配置来源）。
 * 注意：PROJECTS、SOURCE_NOTES、TOOLBOX、NOW_DATA、DEVLOGS、PICKS_DATA、GOALS_DATA
 * 均已迁移至 `src/content/{projects,opensource,pages,devlogs,picks}/` 独立 Markdown 集合；
 * 本文件中对应静态数组仅保留作为最小化单元测试 fixture 的回退数据，日常内容维护请直接编辑对应 Markdown。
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

export const PROJECTS: ProjectItem[] = [
  {
    id: 'interview',
    title: '知链睿答',
    type: '智能面试辅助平台',
    stack: 'Spring AI  /  pgvector  /  Redis Stream',
    question: '把面试报告交给后台生成，提交请求先返回。',
    posts: ['rag-basics', 'sse-websocket', 'redis-core'],
    intro: '上传面试资料后，系统会从知识库中找出与问题相关的段落，支持简历分析、模拟面试和报告生成。',
    steps: ['文档切分', '向量检索', '流式回答'],
    detail: 'TokenTextSplitter 切分文档，DashScope 批量生成向量，pgvector 与 HNSW 检索。Redis Stream 处理异步任务，支持失败重试。',
    footStack: 'Java 21 · Spring Boot 4 · Spring AI · pgvector · Redis Stream',
  },
  {
    id: 'auth',
    title: 'UniAuth',
    type: '通用权限中台',
    stack: 'Spring Security  /  MySQL  /  Redis',
    question: '角色权限变了，Redis 里的旧记录怎么办？',
    posts: ['mysql-core', 'java-collection-questions-01', 'java-concurrency'],
    intro: '将用户、角色与可访问的资源关联起来，统一管理账户、菜单、按钮权限和操作日志。',
    steps: ['用户账户', '角色分配', '资源授权'],
    detail: 'Spring Security 认证，RBAC 角色授权，MySQL 与 Redis 的 Cache-Aside 和延迟双删，AOP 异步记录操作日志。',
    footStack: 'Spring Security · MyBatis-Plus · MySQL · Redis · Vue 3',
  },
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

export const SOURCE_NOTES: [string, string, string, string][] = [
  [
    'ahpu_tik',
    '短视频舆情分析平台',
    '从短视频热点到评论情感，探索大模型在舆情分析中的应用。可以从情感分析模块和测试数据脚本读起。',
    'prompt-engineering',
  ],
  [
    'langchain4j-atguiguV5',
    'LangChain4j 实践',
    '用 Java 接入大模型。对照流式对话、记忆和工具调用示例，观察应用如何逐步扩展对话能力。',
    'memory',
  ],
  [
    'mscloudV5',
    'Spring Cloud 支付服务',
    '以支付服务为例练习微服务拆分。对照服务模块和代码生成模块，了解 MyBatis 如何映射数据表与 Java 对象。',
    'maven',
  ],
  [
    'JavaSE',
    'Java SE 练习集',
    '按模块整理 Java 语言练习。可以先运行单个示例，再阅读学生管理练习，看看对象和集合如何组织业务数据。',
    'java-collection-questions-01',
  ],
];

export const PROFILE = {
  email: 'auroral.life@outlook.com',
  brandTag: 'github.com/vcsos',
  github: 'https://github.com/vcsos',
  githubHandle: 'vcsos',
  // 若博客源码仓库公开，填入 "owner/repo" 即可在文章纠错弹窗中启用 GitHub Issue 草稿入口；留空则仅展示复制反馈与联系作者。
  repo: '',
  wechatQr: '/assets/wechat-qr.webp',
  wechatHint: '扫码加微信，欢迎备注来源（如：Aurora 博客 / 技术交流）。',
};

export const TOOLBOX = [
  {
    group: '主力开发',
    items: 'Java 21 · Spring Boot · IntelliJ IDEA（代码规范与效率插件）',
    link: '/notes/idea-plugins',
    label: '插件清单',
  },
  {
    group: 'AI 工作流',
    items: 'Claude Code · CLAUDE.md · SKILL.md · Spec Coding',
    link: '/notes/claude-md',
    label: '工作流笔记',
  },
  {
    group: '数据与检索',
    items: 'MySQL · PostgreSQL（pgvector）· Redis · Spring AI',
    link: '/notes/rag-basics',
    label: 'RAG 实践',
  },
  {
    group: '版本与构建',
    items: 'Git · Maven · 本地字体子集与分片脚本',
    link: '/notes/git',
    label: 'Git 笔记',
  },
];

export const NOW_DATA = {
  updated: '2027-01',
  status: '持续沉淀 Java 后端与 AI 工程实战，一边写项目手记，一边打磨自己的个人知识库。',
  focus: [
    {
      title: '打磨知链睿答的检索与异步链路',
      detail: '继续围绕文档切分、短查询改写与 Redis Stream 异步任务整理真实对比案例，把经验反哺到 RAG 笔记里。',
      link: '/projects/interview',
      label: '看项目手记',
    },
    {
      title: '夯实 Java 后端与底层存储',
      detail: '按学习路线复盘并发锁机制、JVM、MySQL 索引事务与 Redis 缓存一致性，确保每篇笔记都能直接拿来排查或复习。',
      link: '/paths',
      label: '看学习路线',
    },
    {
      title: '试验 AI 辅助研发边界',
      detail: '在日常编码与文档整理中持续迭代 CLAUDE.md、SKILL.md 和 Spec Coding，记录哪些步骤交给模型更省力、哪些必须人工验收。',
      link: '/notes/spec-coding',
      label: '读 Spec Coding',
    },
    {
      title: '推进 Aurora 站点工程化',
      detail: '刚完成中文字体子集化、锁定增量分片与 CLS 稳定优化；接下来把这套交互原型平滑迁入正式 Astro 工程。',
      link: '/devlog',
      label: '翻开发短记',
    },
  ],
  reading: [
    {
      title: 'RAG 召回质量与评估方法',
      note: '重点对比固定长度切分与语义切分，以及混合检索合并排序的实操细节。',
    },
    {
      title: 'Agent 记忆分层与循环收敛',
      note: '关注短期上下文压缩、长期记忆检索与工作流终止条件防护。',
    },
    {
      title: '高并发缓存与权限一致性',
      note: '结合 UniAuth 的延迟双删记录，梳理读写并发窗口下的取舍方案。',
    },
  ],
};

export const DEVLOGS: DevlogItem[] = [
  {
    date: '2026-12-31',
    tag: '前端与工具',
    source: 'Aurora · 性能优化',
    title: '中文字体从 8.68 MB 压到 97.9 KB',
    issue: '站点本地化中文字体后，首页首次访问要拉取超过 8 MB 字体资源，且全量分片在新增文章时容易导致旧缓存整体失效。',
    fix: '改用 Noto Sans SC 本地子集化与 unicode-range 自动分片，默认锁定既有分片哈希、仅向末尾追加新字，宋体和 MiSans 按需加载。首页字体降至 97.9 KB，页面合计 280 KB。',
    link: '/now',
    label: '看近期站点进展',
  },
  {
    date: '2026-12-31',
    tag: '前端与工具',
    source: 'Aurora · 版面稳定',
    title: '为什么手机端首屏 CLS 会飙到 0.999？',
    issue: '实测加载性能时发现页面首屏出现整屏下跳。排查后定位到空 header 在脚本挂载前高度只有 1 px，渲染导航栏瞬间把正文和页脚整块往下推了 64–76 px。',
    fix: '给顶栏预留 min-height: var(--bar)，并为无衬线和宋体补充度量对齐的本地回退族（ascent/descent-override）。即使人为延迟 350 ms 加载字体，首页与文章页 CLS 也压到了 0.00005 以内。',
    link: '/notes/rag-basics',
    label: '打开文章体验加载',
  },
  {
    date: '2026-12-31',
    tag: 'Java 与缓存',
    source: 'Redis 笔记 · 检索排错',
    title: '搜「大量」为什么漏掉了 Redis 笔记？',
    issue: '检查字体扩展分片时发现 19 个康熙部首全部来自同一篇 Redis 笔记，例如码位为 U+2F24 的部首看起来和标准汉字「大」几乎一样，既触发了多余字库，又导致全文检索匹配不到。',
    fix: '在 build-index.cjs 解析前加入康熙部首区间（U+2F00–U+2FDF）的 NFKC 规范化，重新清洗正文与索引。扩展分片瞬间瘦身，全文搜索「大量」恢复正常命中。',
    link: '/notes/redis-core',
    label: '去看 Redis 笔记',
  },
  {
    date: '2026-12-30',
    tag: 'AI 工程',
    source: 'RAG 笔记 · 文档切分',
    title: '单独读一段切片，能看懂「它」指代谁吗？',
    issue: '按字数硬切长文档后，很多召回片段里只剩代词或孤立结论，上一段的主语和前提条件被切丢了，模型只能顺着片段去猜。',
    fix: '在 RAG 笔记第九节补充了语义缺失检查旁注：先抽读单段切片判断主语是否完整，再决定按语义边界切分还是增加上下文重叠。',
    link: '/notes/rag-basics#document-splitting',
    label: '看文档切分与旁注',
  },
  {
    date: '2026-12-28',
    tag: '前端与工具',
    source: 'Aurora · 阅读页',
    title: '鼠标移到代码上，文章就滚不动了',
    issue: '一段 Markdown 明明没有纵向滚动条，滚轮却在这里停住了。排查时发现，代码块和弹窗共用了 overscroll-behavior: contain。',
    fix: '把限制留给横向滚动，纵向改回 auto。表格也一起检查了。现在鼠标停在示例上，仍然可以往下读。',
    link: '/notes/agent-skills#frontmatter',
    label: '去看这段 Markdown',
  },
  {
    date: '2026-12-26',
    tag: 'AI 工程',
    source: '知链睿答 · 文档入库',
    title: '一篇文档拆出了十几个片段',
    issue: '切分完文档，还有一道限制。当时用的 DashScope 接口每次最多接收 10 条输入。',
    fix: '把切片按每批最多 10 条拆开提交。文档切多长取决于上下文，分几批发送则取决于接口限制。',
    link: '/projects/interview',
    label: '看向量化任务的处理过程',
  },
  {
    date: '2026-12-24',
    tag: 'Java 与缓存',
    source: 'UniAuth · 角色授权',
    title: '删过的缓存，为什么还会有旧值？',
    issue: '有一种时序很容易漏掉。读请求已经拿到旧数据，写请求随后更新数据库、清掉缓存，这时读请求才把旧结果写回去。',
    fix: '我在第一次删除之后又安排了一次延迟删除，缩短旧值可能留在缓存里的时间。',
    link: '/projects/auth',
    label: '看角色权限的更新顺序',
  },
];

export const PICKS_DATA: PickItem[] = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    subtitle: 'AI 终端编程助手',
    category: 'AI编程',
    year: 2026,
    url: 'https://docs.anthropic.com/en/docs/claude-code',
    summary: '直接在终端读写代码库、执行测试与排查故障。配合 CLAUDE.md、MCP 与规范清单，把探索、规划和执行拆清楚。',
    shareHref: '/notes/claude-md',
  },
  {
    id: 'intellij-idea',
    name: 'IntelliJ IDEA',
    subtitle: 'Java 主力开发 IDE',
    category: '效率开发',
    year: 2026,
    url: 'https://www.jetbrains.com/idea/',
    summary: '重度 Java 项目的代码导航、重构与调试中心。挑几款顺手的代码规范、快捷键和依赖分析插件，能少踩很多低级坑。',
    shareHref: '/notes/idea-plugins',
  },
  {
    id: 'spring-ai',
    name: 'Spring AI',
    subtitle: 'Java 生态 AI 应用框架',
    category: 'AI编程',
    year: 2026,
    url: 'https://spring.io/projects/spring-ai',
    summary: '把对话模型、向量嵌入与 VectorStore 统一成熟悉的 Spring 抽象。知链睿答里的文档切分与 RAG 链路就跑在它上面。',
    shareHref: '/picks/spring-ai',
    guide: {
      lead: '在 Java 项目里接入大模型，最麻烦的是不同厂商的 SDK、流式响应和向量库接口各写一套。Spring AI 用统一抽象把这些差异收口，适合直接嵌进现有 Spring Boot 服务。',
      steps: [
        {
          title: '01 · 统一模型调用与流式输出',
          body: '通过 ChatClient 编排系统提示词、上下文与结构化输出，搭配 Spring WebFlux 或 SSE 接口向前端逐字推送回答。',
        },
        {
          title: '02 · 文档切分与分批向量化',
          body: '先用 TokenTextSplitter 按上下文窗口切分资料，再针对嵌入接口的单次条数上限（例如每批 10 条）分批写入向量库，避免大文档超时。',
        },
        {
          title: '03 · 对接 pgvector 做相似度检索',
          body: '引入 PgVectorStore 后，可以把原始片段、来源元数据与向量存在同一套 PostgreSQL 里，后续扩展过滤条件和混合检索更顺手。',
        },
      ],
      tips: '生产环境不要把整份资料向量化和报告生成塞进同步 HTTP 请求里，建议像知链睿答一样交给 Redis Stream 异步消费并支持失败重试。',
      related: ['rag-basics', 'sse-websocket'],
      project: 'interview',
    },
  },
  {
    id: 'langchain4j',
    name: 'LangChain4j',
    subtitle: 'Java 大模型集成工具库',
    category: 'AI编程',
    year: 2026,
    url: 'https://docs.langchain4j.dev/',
    summary: '用声明式 AI Services 接口组织多轮记忆、流式对话与本地工具调用，适合快速搭建独立的智能体与工作流实验。',
    shareHref: '/picks/langchain4j',
    guide: {
      lead: '如果不想强绑定整套 Spring Boot 版本，LangChain4j 是非常轻巧的 Java AI 编排库。用接口注解就能把提示词、聊天记忆和函数调用串起来。',
      steps: [
        {
          title: '01 · 用 AI Services 声明对话接口',
          body: '把提示词模板与入参定义为普通 Java 接口，由框架自动代理调用大模型，业务代码保持干净可读。',
        },
        {
          title: '02 · 挂载窗口记忆与持久化存储',
          body: '通过 ChatMemoryProvider 为每个会话隔离短期窗口，并把历史消息落盘到 Redis 或关系型数据库，会话断开也能续接。',
        },
        {
          title: '03 · 注册 @Tool 本地工具与护栏',
          body: '给业务方法加上 @Tool 描述即可让模型按需调用，同时给每轮调用设置最大步数与参数校验，防止循环放大。',
        },
      ],
      tips: '调试 Agent 工具调用时，务必把模型发出的原始参数和工具返回值记录到日志，先分清是提示词歧义还是工具接口异常。',
      related: ['memory', 'agent-basics', 'workflow'],
      repo: 'langchain4j-atguiguV5',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    subtitle: '本地 Markdown 知识库',
    category: '效率开发',
    year: 2025,
    url: 'https://obsidian.md/',
    summary: '笔记全部以纯文本离线保存。用双向链接把零散问题串成知识网络，打开关系图谱就能一眼看到概念之间怎样互相引用。',
    shareHref: '/picks/obsidian',
    guide: {
      lead: '长期写技术笔记，最重要的不是花哨排版，而是十年后文件还能直接打开、且新旧知识点能彼此串起来。Obsidian 的本地目录模式和双链刚好解决这两个问题。',
      steps: [
        {
          title: '01 · 按主题建库，保持纯 Markdown 文件',
          body: '直接用本地文件夹分出 Java 并发、数据库、AI 应用等目录，配合 Git 同步版本历史，随时可以迁移到任何静态站点。',
        },
        {
          title: '02 · 用 [[双链]] 连接问题与原理',
          body: '写项目踩坑时，顺手把涉及的底层概念（如延迟双删、HNSW 索引、幂等键）链接到基础笔记，日积月累自然长出个人图谱。',
        },
        {
          title: '03 · 控制插件数量，优先保稳定',
          body: '只保留大纲、代码块与图片管理等核心能力，避免过度折腾主题和复杂语法导致离开客户端就无法正常渲染。',
        },
      ],
      tips: '整理面试或项目复盘时，先按问题建最小卡片笔记，再汇总成长文，比从空白页硬写一篇万字教程更容易坚持。',
      related: ['git', 'spec-coding'],
    },
  },
  {
    id: 'pgvector',
    name: 'pgvector',
    subtitle: 'PostgreSQL 向量检索扩展',
    category: 'AI编程',
    year: 2025,
    url: 'https://github.com/pgvector/pgvector',
    summary: '不用额外部署专用向量数据库，直接在 PostgreSQL 里存放 1024 维向量并建立 HNSW 索引，事务和元数据过滤一步到位。',
    shareHref: '/notes/rag-basics#postgresql',
  },
  {
    id: 'git',
    name: 'Git',
    subtitle: '分布式版本控制系统',
    category: '效率开发',
    year: 2025,
    url: 'https://git-scm.com/',
    summary: '理解快照模型与工作区、暂存区、版本库三种状态，比死记几十条命令更能让你在合并冲突和版本回退时保持淡定。',
    shareHref: '/notes/git',
  },
  {
    id: 'maven',
    name: 'Apache Maven',
    subtitle: 'Java 构建与依赖管理',
    category: '效率开发',
    year: 2025,
    url: 'https://maven.apache.org/',
    summary: '理清 GAV 坐标、中央与本地仓库、依赖传递冲突以及多模块父子工程拆分，是接手任何中大型 Java 项目的第一步。',
    shareHref: '/notes/maven',
  },
];

export const GOALS_DATA: {
  year: string;
  updated: string;
  motto: string;
  items: GoalEntry[];
} = {
  year: '2027',
  updated: '2027-01',
  motto: '把技术能力、个人 IP、求职冲刺、基础设施和英语长期主义落到可执行的清单里。',
  items: [
    {
      tag: '个人 IP 与收益',
      status: '进行中',
      title: '编程技能 + AI 开发打造个人网站与 IP，接单产生额外收益',
      detail: '结合编程能力与 AI 开发持续打磨 Aurora 个人网站和内容影响力，靠真实项目与工程文章建立信任，承接开发与定制需求，产生额外收益。',
      link: '/projects',
      label: '看实战项目',
    },
    {
      tag: '职业发展',
      status: '进行中',
      title: '准备春招，找到理想工作',
      detail: '系统复盘 Java 后端并发、集合、JVM、MySQL、Redis 与 AI 应用核心知识，结合知链睿答与 UniAuth 实战案例持续打磨面试表达，全力备战春招。',
      link: '/paths',
      label: '看学习路线',
    },
    {
      tag: '工具与基建',
      status: '计划中',
      title: '续费 OurPlay 会员，购买学生认证特惠云服务器',
      detail: '完成 OurPlay 会员续费以保障日常开发工具与外文资料访问，并利用学生认证特惠价格购置云服务器，为个人网站与在线项目部署搭好基础设施。',
      link: '/picks',
      label: '看精选推荐',
    },
    {
      tag: '英语能力',
      status: '进行中',
      title: '英语达到 8000 词汇量，读懂计算机专业文档并实现英文交流',
      detail: '坚持每日背词与技术原版文档精读，突破 8000 词汇量门槛，能够无障碍阅读计算机专业文档，并逐步实现顺畅的英文读写与交流。',
      link: '/now',
      label: '看目前工作',
    },
  ],
};

export function shelfById(id: string): Shelf | undefined {
  return SHELVES.find(s => s.id === id);
}

export function seriesById(id: string): SeriesItem | undefined {
  return SERIES.find(s => s.id === id);
}

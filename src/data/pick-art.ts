const DOTS = `<circle cx="16" cy="14" r="3.4" fill="#ef6b63"/><circle cx="27" cy="14" r="3.4" fill="#f3be4f"/><circle cx="38" cy="14" r="3.4" fill="#61c454"/>`;

const ICONS: Record<string, string> = {
  'claude-code': `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#1e2433"/><path d="m14 18 7 6-7 6M24 30h10" fill="none" stroke="#96c6ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'intellij-idea': `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#192842"/><rect x="8" y="8" width="32" height="32" rx="7" fill="#235da3" opacity=".32"/><path d="M16 16h5m-2.5 0v14m-2.5 0h5M28 16v10c0 3-1.8 4.4-4.5 4.4-1.3 0-2.3-.4-3-1" fill="none" stroke="#f1f4ff" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 35h10" stroke="#96c6ff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  'spring-ai': `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#16352d"/><path d="M35 13c-10 1-19 7-20 18 7 2 16-2 19-10 1-3 1-5 1-8Z" fill="#52c48c" opacity=".92"/><path d="M15 33c4-6 10-10 16-14" fill="none" stroke="#16352d" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="31" r="3" fill="#b7f5d2"/></svg>`,
  langchain4j: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#1b2b45"/><rect x="10" y="18" width="14" height="12" rx="6" fill="none" stroke="#96c6ff" stroke-width="2.8"/><rect x="24" y="18" width="14" height="12" rx="6" fill="none" stroke="#f1f4ff" stroke-width="2.8"/></svg>`,
  obsidian: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#231f3a"/><path d="m25 9 11 10-4 17-10 3-9-11 4-14Z" fill="#8b6cf6"/><path d="m25 9-3 16 10 11 4-17Z" fill="#b49dff" opacity=".75"/><path d="m22 25-9 3 9 11Z" fill="#5d3fd3"/></svg>`,
  pgvector: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#1a2f4d"/><ellipse cx="24" cy="15" rx="11" ry="4.5" fill="none" stroke="#96c6ff" stroke-width="2.4"/><path d="M13 15v16c0 2.5 4.9 4.5 11 4.5s11-2 11-4.5V15" fill="none" stroke="#96c6ff" stroke-width="2.4"/><circle cx="20" cy="24" r="2.2" fill="#f1f4ff"/><circle cx="29" cy="22" r="2.2" fill="#f1f4ff"/><path d="m20 24 9-2" stroke="#96c6ff" stroke-width="1.8"/></svg>`,
  git: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#2f201d"/><path d="M18 14v20M18 22c0-4 12-2 12-8" fill="none" stroke="#f07855" stroke-width="2.8" stroke-linecap="round"/><circle cx="18" cy="14" r="3.4" fill="#fff"/><circle cx="18" cy="34" r="3.4" fill="#fff"/><circle cx="30" cy="14" r="3.4" fill="#f07855"/></svg>`,
  maven: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#282138"/><path d="M13 33V16l11 10 11-10v17" fill="none" stroke="#c3a6ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 36h22" stroke="#96c6ff" stroke-width="2.2" stroke-linecap="round"/></svg>`,
};

const PREVIEWS: Record<string, string> = {
  'claude-code': `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="#181e2c" stroke="#2c374c"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="#20283a"/>
      <rect x="18" y="31" width="324" height="11" fill="#20283a"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="#a8b8ce" font-size="11" font-family="var(--mono)">claude · Aurora-guide</text></g>
      <text x="34" y="64" fill="#8fbaff" font-size="11.5" font-family="var(--mono)">&gt; 读取 CLAUDE.md 与项目规范</text>
      <rect x="34" y="74" width="132" height="22" rx="5" fill="#23334d"/><text x="44" y="89" fill="#dbe8ff" font-size="10.5">探索 · 规划 · 执行</text>
      <rect x="176" y="74" width="88" height="22" rx="5" fill="#1d3832"/><text x="186" y="89" fill="#8be8be" font-size="10.5">MCP 已接入</text>
      <text x="34" y="118" fill="#c7d4e6" font-size="11" font-family="var(--mono)">✓ 已生成字体分片 manifest.json</text>
      <text x="34" y="138" fill="#c7d4e6" font-size="11" font-family="var(--mono)">✓ 22 篇文章与离线校验通过</text>
      <rect x="34" y="154" width="292" height="22" rx="5" fill="#121824" stroke="#2b374d"/>
      <text x="44" y="169" fill="#90a3bc" font-size="10.5" font-family="var(--mono)">$ node build-fonts.mjs --check</text>
    </svg>`,
  'intellij-idea': `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="var(--paper)" stroke="var(--line)"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="var(--hover)"/>
      <rect x="18" y="31" width="324" height="11" fill="var(--hover)"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">InterviewService.java</text></g>
      <rect x="18" y="42" width="96" height="150" fill="var(--code-paper)"/><path d="M114 42v150" stroke="var(--line)"/>
      <text x="28" y="64" fill="var(--muted)" font-size="10.5">src / main</text>
      <rect x="24" y="74" width="84" height="20" rx="4" fill="var(--pale)"/><text x="32" y="88" fill="var(--blue)" font-size="10.5" font-weight="600">RagService</text>
      <text x="32" y="110" fill="var(--muted)" font-size="10.5">TokenSplit</text>
      <text x="32" y="130" fill="var(--muted)" font-size="10.5">StreamJob</text>
      <text x="128" y="68" fill="var(--blue)" font-size="11" font-family="var(--mono)">@Service</text>
      <text x="128" y="88" fill="var(--ink)" font-size="11" font-family="var(--mono)">public class RagService {</text>
      <text x="140" y="108" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">// CheckStyle · SonarLint OK</text>
      <text x="140" y="128" fill="var(--blue)" font-size="11" font-family="var(--mono)">return vectorStore.search(q);</text>
      <text x="128" y="148" fill="var(--ink)" font-size="11" font-family="var(--mono)">}</text>
      <rect x="128" y="160" width="198" height="20" rx="4" fill="var(--pale)"/><text x="137" y="174" fill="var(--blue)" font-size="10.5">插件检查：0 告警 · 快捷键就绪</text>
    </svg>`,
  'spring-ai': `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="var(--paper)" stroke="var(--line)"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="var(--hover)"/>
      <rect x="18" y="31" width="324" height="11" fill="var(--hover)"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">Spring AI · RAG Pipeline</text></g>
      <rect x="34" y="64" width="84" height="36" rx="7" fill="var(--code-paper)" stroke="var(--line)"/><text x="76" y="86" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="600">文档切分</text>
      <rect x="138" y="64" width="84" height="36" rx="7" fill="var(--svg-green-bg)" stroke="var(--svg-green-stroke)"/><text x="180" y="86" text-anchor="middle" fill="var(--svg-green-ink)" font-size="11.5" font-weight="600">向量编码</text>
      <rect x="242" y="64" width="84" height="36" rx="7" fill="var(--pale)" stroke="var(--blue)"/><text x="284" y="86" text-anchor="middle" fill="var(--blue)" font-size="11.5" font-weight="600">pgvector</text>
      <path d="M118 82h18M222 82h18" stroke="var(--control-line)" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="34" y="120" width="292" height="54" rx="8" fill="var(--code-paper)" stroke="var(--line)"/>
      <text x="46" y="142" fill="var(--blue)" font-size="11" font-family="var(--mono)">ChatClient.prompt().advisors(rag)</text>
      <text x="46" y="162" fill="var(--muted)" font-size="10.5">批量 10 条入库 · Redis Stream 异步 · SSE</text>
    </svg>`,
  langchain4j: `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="#1a2232" stroke="#2d394e"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="#222d40"/>
      <rect x="18" y="31" width="324" height="11" fill="#222d40"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="#a8b8ce" font-size="11" font-family="var(--mono)">Assistant.java · LangChain4j</text></g>
      <text x="34" y="66" fill="#96c6ff" font-size="11" font-family="var(--mono)">interface Assistant {</text>
      <text x="46" y="88" fill="#c7d5e8" font-size="11" font-family="var(--mono)">TokenStream chat(@MemoryId String id,</text>
      <text x="46" y="106" fill="#c7d5e8" font-size="11" font-family="var(--mono)">                 @UserMessage String q);</text>
      <text x="34" y="126" fill="#96c6ff" font-size="11" font-family="var(--mono)">}</text>
      <rect x="34" y="142" width="84" height="24" rx="5" fill="#24354e"/><text x="76" y="158" text-anchor="middle" fill="#d9e8ff" font-size="10.5">流式对话</text>
      <rect x="128" y="142" width="84" height="24" rx="5" fill="#24354e"/><text x="170" y="158" text-anchor="middle" fill="#d9e8ff" font-size="10.5">会话记忆</text>
      <rect x="222" y="142" width="96" height="24" rx="5" fill="#203b39"/><text x="270" y="158" text-anchor="middle" fill="#9be8d0" font-size="10.5">@Tool 调用</text>
    </svg>`,
  obsidian: `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="#1e1c2b" stroke="#34304c"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="#262338"/>
      <rect x="18" y="31" width="324" height="11" fill="#262338"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="#bfb7dd" font-size="11">Obsidian · 知识图谱</text></g>
      <text x="34" y="64" fill="#aba0dd" font-size="10.5">技术笔记 / 缓存架构</text>
      <text x="34" y="85" fill="#f2f0ff" font-size="12.5" font-weight="600">怎样避免缓存旧值？</text>
      <text x="34" y="107" fill="#ccc7e3" font-size="10.5">先更新库，再执行</text>
      <text x="34" y="124" fill="#b79dff" font-size="10.5">[[延迟双删]] 与 [[Redis]]。</text>
      <text x="34" y="146" fill="#ccc7e3" font-size="10.5">关联 [[UniAuth]] 撤权流程。</text>
      <text x="34" y="173" fill="#a29ac2" font-size="10.5">· 3 条反向链接</text>
      <g stroke="#6c5cb8" stroke-width="1.2" opacity=".8">
        <line x1="258" y1="112" x2="220" y2="78"/><line x1="258" y1="112" x2="306" y2="82"/>
        <line x1="258" y1="112" x2="224" y2="152"/><line x1="258" y1="112" x2="308" y2="148"/>
        <line x1="220" y1="78" x2="306" y2="82"/>
      </g>
      <circle cx="258" cy="112" r="9" fill="#a88bfa"/>
      <circle cx="220" cy="78" r="5" fill="#7a68c7"/><circle cx="306" cy="82" r="5" fill="#7a68c7"/>
      <circle cx="224" cy="152" r="4.5" fill="#7a68c7"/><circle cx="308" cy="148" r="5" fill="#7a68c7"/>
      <text x="258" y="134" text-anchor="middle" fill="#f2f0ff" font-size="10.5">缓存一致性</text>
      <text x="220" y="67" text-anchor="middle" fill="#d2cbf0" font-size="10.5">双删</text>
      <text x="306" y="71" text-anchor="middle" fill="#d2cbf0" font-size="10.5">UniAuth</text>
    </svg>`,
  pgvector: `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="var(--paper)" stroke="var(--line)"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="var(--hover)"/>
      <rect x="18" y="31" width="324" height="11" fill="var(--hover)"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">PostgreSQL + pgvector</text></g>
      <text x="34" y="68" fill="var(--blue)" font-size="11" font-family="var(--mono)">CREATE INDEX USING hnsw</text>
      <text x="34" y="86" fill="var(--text)" font-size="11" font-family="var(--mono)">(embedding vector_cosine_ops);</text>
      <rect x="34" y="102" width="292" height="72" rx="8" fill="var(--code-paper)" stroke="var(--line)"/>
      <text x="48" y="125" fill="var(--ink)" font-size="11" font-weight="600">Top-3 相似片段（1024 维）</text>
      <rect x="48" y="136" width="214" height="8" rx="4" fill="var(--blue)" opacity=".85"/><text x="274" y="144" fill="var(--blue)" font-size="10.5" font-family="var(--mono)">0.91</text>
      <rect x="48" y="153" width="170" height="8" rx="4" fill="var(--blue)" opacity=".48"/><text x="274" y="161" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">0.84</text>
    </svg>`,
  git: `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="var(--paper)" stroke="var(--line)"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="var(--hover)"/>
      <rect x="18" y="31" width="324" height="11" fill="var(--hover)"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">git log --graph</text></g>
      <path d="M58 84h244M128 84c16 0 18 44 38 44h54c20 0 22-44 38-44" fill="none" stroke="var(--blue)" stroke-width="2.4"/>
      <circle cx="72" cy="84" r="6" fill="var(--blue)"/><circle cx="128" cy="84" r="6" fill="var(--blue)"/>
      <circle cx="192" cy="128" r="6" fill="var(--svg-warm)"/><circle cx="258" cy="84" r="6" fill="var(--blue)"/><circle cx="302" cy="84" r="6" fill="var(--blue)"/>
      <text x="72" y="67" text-anchor="middle" fill="var(--muted)" font-size="10.5" font-family="var(--mono)">init</text>
      <text x="192" y="151" text-anchor="middle" fill="var(--svg-warm)" font-size="10.5" font-family="var(--mono)">feat/fonts</text>
      <text x="302" y="67" text-anchor="middle" fill="var(--blue)" font-size="10.5" font-family="var(--mono)">main</text>
      <text x="34" y="177" fill="var(--muted)" font-size="10.5">工作区 → 暂存区 → 本地快照仓库</text>
    </svg>`,
  maven: `<svg viewBox="0 0 360 206" aria-hidden="true">
      <rect x="18" y="14" width="324" height="178" rx="11" fill="var(--paper)" stroke="var(--line)"/>
      <rect x="18" y="14" width="324" height="28" rx="11" fill="var(--hover)"/>
      <rect x="18" y="31" width="324" height="11" fill="var(--hover)"/>
      <g transform="translate(18 14)">${DOTS}<text x="162" y="18" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">pom.xml · 多模块管理</text></g>
      <rect x="112" y="56" width="136" height="30" rx="6" fill="var(--pale)" stroke="var(--blue)"/><text x="180" y="75" text-anchor="middle" fill="var(--blue)" font-size="11" font-weight="600">aurora-parent</text>
      <path d="M180 86v18M86 104h188M86 104v14M180 104v14M274 104v14" fill="none" stroke="var(--control-line)" stroke-width="1.5"/>
      <rect x="38" y="118" width="96" height="30" rx="6" fill="var(--code-paper)" stroke="var(--line)"/><text x="86" y="137" text-anchor="middle" fill="var(--ink)" font-size="10.5">common</text>
      <rect x="132" y="118" width="96" height="30" rx="6" fill="var(--code-paper)" stroke="var(--line)"/><text x="180" y="137" text-anchor="middle" fill="var(--ink)" font-size="10.5">api-core</text>
      <rect x="226" y="118" width="96" height="30" rx="6" fill="var(--code-paper)" stroke="var(--line)"/><text x="274" y="137" text-anchor="middle" fill="var(--ink)" font-size="10.5">ai-worker</text>
      <text x="180" y="175" text-anchor="middle" fill="var(--muted)" font-size="10.5">统一依赖版本 · 生命周期打包</text>
    </svg>`,
};

export function pickIconSvg(id: string): string {
  return ICONS[id] || ICONS.obsidian;
}

export function pickPreviewSvg(id: string): string {
  return PREVIEWS[id] || PREVIEWS.obsidian;
}

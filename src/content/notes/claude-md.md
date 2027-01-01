---
title: "我的 Claude Code 工作流：从 CLAUDE.md 到自动化"
rawTitle: "灵魂文件：CLAUDE.md"
shortTitle: "Claude Code 工作流"
dir: "ai"
date: "2026-05-22"
minutes: 6
intro: " 灵魂文件：CLAUDE.md,Claude Code 的项目说明书以及模型上下文协议（MCP）,高效工作流"
author: "Aurora"
license: true
tags:
  - "Claude Code"
  - "CLAUDE.md"
  - "MCP"
  - "AI 编程"
series: "ai-coding-workflow"
seriesOrder: 1
difficulty: "beginner"
---
## 导读 {#intro}

1. Claude Code 的项目说明书
   Claude在启动时会自动读取该文件。
   - 核心内容：常用Bash命令、核心工具函数、代码风格指南（如使用ES Modules而非CommonJS）、测试指令、分支命名规范等。
   - 防止策略：
     - 项目级(推荐)：放在仓库根目录并提交至Git，实现团队共享
     - 全局级：~/.claude/CLAUDE.md，适合于所有本地项目
     - 子目录级：Monorepo架构下，子目录的CLAUDE.md会被按需加载
   - **动态更新技巧：在对话中按#键，给claude一个指令，让他自动把当前的上下文总结并写入CLAUDE.md**
2. 权限与工具管理
   默认情况下，Claude执行敏感操作（如写文件、Git提交）需要逐一授权。
   - 白名单化：使用`/permissions`命令或者编辑`.claude/settings.json`,将`Edit`,`git commit`等高频且你信任的操作加入白名单，大幅减少交互中断，实现“沉浸式编程”
   - GitHub集成：强烈建议安装` gh  ` CLI，Claude能够直接调用它来创建PR、读取Issue或处理Code Review评论

## 强化能力：赋予 Claude 更多“手脚” {#capabilities}

`ClaudeCode不仅仅是一个对话框，它继承整个Shell环境`

### 1.模型上下文协议（MCP） {#mcp}

MCP是扩展Claude能力的关键。通过连接MCP服务器，可以让Claude具备：

- 网页浏览（如通过Puppeteer）
- 数据库查询（如连接PostgreSQL或MySQL）
- 第三方API调用（如Sentry、Slack）
- 项目级共享：将`.mcp.json`检入仓库，让团队成员开箱即用相同的工具集

![MCP 服务器连接网页浏览、数据库查询、第三方 API 和项目级共享配置。](</assets/articles/ClaudeCode/Claude001/assets/MCP.webp> "MCP")

### 2.自定义斜杠命令 {#slash-commands}

对于重复性的复杂任务，可以在`.claude/commands`目录中创建Markdown模板，将其固化为命令

- 实例：创建一个`/fix-issue $ARGUMENTS`命令
- 效果：输入`/fix-issue 1024`,Claude自动执行：查看Issue->搜索代码#1024 ->搜索相关代码 ->编写修复 ->运行测试 -> 提交PR

## 实战模式：高效工作流 {#workflows}

### 1.探索-规划-执行 {#explore-plan-code}

适用于需求模糊或复杂的场景

- Explore：让Claude阅读文件、日志或URL，明确告诉它“先阅读，暂时不要写代码”
- Plan：使用"think"关键词触发深度思考模式，让它输出详细的实施计划。
- Code：你确认计划无误后，再次让它动手实现
- Verify：让它自己运行测试或检查代码

![先阅读代码，再制定计划，经确认后实施并运行测试。](</assets/articles/ClaudeCode/Claude001/assets/探索规划执行.webp> "探索规划执行")

### 2.测试驱动开发（TDD） {#tdd}

`AI编程中最稳健、幻觉最少的模式`

- 写测试：让Claude基于需求编写测试用例（此时不写实现代码）
- 红灯：运行测试，确认失败（确保测试有效）
- 绿灯：让Claude编写代码，直到测试通过
- 重构：在测试的保护下，让Claude优化代码结构

![先根据需求编写测试并验证失败，再编写代码让测试通过，最后在测试保护下重构。](</assets/articles/ClaudeCode/Claude001/assets/测试.webp> "测试")

### 3.视觉迭代（Visual Iteration） {#visual-iteration}

`适用于前端开发`

- 投喂：截图、拖拽设计图给Claude
- 实现：让Claude写代码
- 反馈：截屏运行结果发回给Claude,让它对比差异并修正

### 4.代码库问答 {#codebase-questions}

`新入职或接收代码时可使用`

- “日志系统时怎么工作的”
- “这个Async函数在第120行时是做什么的？”
- Claude会自动`grep`、读取文件并总结答案，大大降低认知负荷

### 5.Git/GitHub自动化 {#git-automation}

`让Claude成为你的Release Manager`

- "分析刚才的修改，写一个Commit Message"
- "查看Issue #123",分析原因并修复，然后提一个PR
- "解决这个Rebase冲突"

## 优化与自动化 {#automation}

### 1.多实例协作 {#multiple-instances}

- AB角色：一个写代码，另一个在独立终端中负责审查或写测试
- GitWorktrees：在不同的目录中检出不同分支，同时开启多个Claude实例处理不相关的Feature，互不干扰。

### 2.无头模式 {#headless}

`将Claude集成到脚本或CI/CD中`

- 使用：使用`claude -p "指令"`可以在CI / CD或脚本中调用Claude，示例：`claude -p "prompt" --output-format stream-json`
- 场景：自动Issue分类、代码风格检查（Linting）、大规模数据迁移脚本生成

### 3.清单与草稿板 {#checklists}

对于超长任务（如重构100个文件）：

- 让Claude先生成一个Markdown Checklist
- 每完成一项,让它勾选一项。这能有效防止上下文丢失导致的“甚至忘了自己在干什么”

### 4.路线纠偏与上下文管理 {#context-management}

- 及时中断：按Esc键中断Claude的错误尝试,保留上下文并重定向
- 历史回溯：双击Esc编辑之前的提示词，探索不同路径
- 保持专注：任务切换时使用`/clear`重置上下文，防止无关信息干扰AI判断

## 实战总结经验 {#lessons}

除了工具本身，如何与AI沟通决定了上限

### 1.说英文 {#english}

- 原因：虽然Claude中文很好，但编程语境下英文更具确定性。例如，”Modal“比"弹窗"更能让AI联想到具体的组件库实现
- 收益：显著减少幻觉，代码逻辑更准确。这也是强迫自己二次思考需求的过程

### 2.限制工作范围 {#scope}

- 原则：不要试图“一句话生成全栈应用”
- 做法：明确指定修改范围（如“仅限/src/api目录”）,按照数据库->后端逻辑->前端UI的顺序拆解任务

### 3.信息过载由于信息匮乏 {#context}

- 反直觉：提示词不要太短
- 做法：即使简单修改，也要告诉他：
  - 文件位置在哪里
  - 修改的最终母的是什么？（比如为了匹配新的设计风格）
  - 参考组件是什么？
- 原理：大模型本质是概率预测。提供的关联信息（Context）越多,它的联想收敛得越窄,准确率越高

### 4.提供"金标准"范例 {#examples}

- 原理：AI本质上是一个高级的模式补全引擎。它在照猫画虎时表现最好，而让它凭空创造时最容易出现风格偏差。
- 场景：假设你要开发一个新的OrderController,如果不给参考,AI可能会使用过时的@Autowired字段注入，或者忘记使用统一的`Result<T>`包装类,甚至混合MyBatis和JPA
- 做法:
  - 先找到项目中写的最好的现有代码(比如UserContoller.java)
  - 提示词示例:"阅读 /src/main/java/.../UserController.java"及其对应的Service和DTO。参考它的分层架构、构造器注入模式、统一异常处理以及Swagger注解写法,为我生成OrderController的相关代码
- 收益：确保了新旧代码风格的高度一致性，避免了“一个项目，五种代码风格”的诞生

### 5.消除样式：锁定样式标准与组件库 {#style}

- 原理：若不加约束，AI默认会生成最稳妥但最过时的HTML/CSS，要让UI看起来具备专业感，必须限制它的“审美范围”
- 做法：
  - 明确要求使用 Tailwind CSS 或特定的组件库（如 shadcn/ui, Ant Design）
  - 在提示词中加入风格关键词。例如：“使用 **TailwindCSS** ，风格参考 **Linear**  或 **Vercel** ，采用极简主义、大留白、圆角矩形和深色模式。
  - 可以直接告诉它具体的色值（Primary Color）、间距（Spacing）和字体。<strong>提示词示例：</strong>  “请为我编写一个登录卡片。技术栈： React + Tailwind CSS。样式要求： 背景色使用 `#F9FAFB`，主按钮使用 `#000000`，圆角统一为 `rounded-xl`，阴影使用 `shadow-sm`。不要使用任何原生 CSS，全部通过 Tailwind 类实现。
- 收益：生成的代码直接符合项目视觉规范，避免了后续大量的样式重写。

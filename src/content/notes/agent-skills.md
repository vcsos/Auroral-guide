---
title: "写一份 SKILL.md：什么时候用 Skill，什么时候用提示词"
rawTitle: "Agent Skill 的定义、设计哲学以及 SKILL.md 的写法"
shortTitle: "Agent Skill 与 SKILL.md"
dir: "ai"
date: "2026-06-09"
minutes: 5
intro: "Agent Skill 的定义、设计哲学、与 Prompt/MCP/Function Calling 的关系，以及 SKILL.md 的写法"
author: "Aurora"
license: true
tags:
  - "Agent"
  - "SKILL.md"
  - "工程规范"
series: "rag-and-agent"
seriesOrder: 6
difficulty: "intermediate"
---
## 什么是 Agent Skill? {#agent-skill}

**Agent Skill** 是一份用自然语言写成的、可复用的指令集。它把完成某类任务的步骤、规则、经验和坑都记录下来，让 AI 在需要时精准加载，而不是一开始就把所有指南全塞进脑子里，浪费“注意力”。

## Skill 和 Prompt、MCP、Function Calling 有什么联系？ {#skill-vs-prompt}

（1）用户提出任务（Prompt）

（2）宿主把可用Skills的简短描述放进上下文（Skill元数据）

（3）模型判断当前任务命中了某个Skill（Skill路由)

（4）宿主再把完整SKILL.md加载进来(延迟加载)

（5）模型按照Skill里的流程去调工具、读资料、写结果(执行)

Skill 把复杂任务的做法提前写下来，至于执行时调不调工具看具体场景。有的 Skill 全程不需要外部工具，比如 [sanyuan-skills](https://github.com/sanyuan0704/sanyuan-skills) 里的 Code Review Expert，它只是告诉模型从 SOLID、安全、性能等维度依次审查；有的 Skill 会一路调 MCP、跑脚本、读参考文件。

## SKILL.md 到底怎么写? {#skill-file}

最小可用的Skill：在一个目录加一个Markdown文件SKILL.md

基本结构:

```latex
skill-name/
├── SKILL.md          # 主文件，触发时加载
├── scripts/          # 实用脚本（执行，不需要加载到上下文）
├── references/       # 参考资料（按需加载）
└── assets/           # 模板和静态文件（按需加载）
```

`SKILL.md` 分两部分：

1. 前面是 **YAML 前置元数据**，告诉宿主“我是谁、什么时候该用我”；
2. 后面是**正文**，写具体流程、约束、示例和失败处理。

例如：Superpowers的TDD

### 元数据 {#metadata-example}

```latex
---
name: test-driven-development
description: Use when implementing any feature or bugfix, before writing implementation code
---
```

### 正文 {#body-example}

```latex
# TDD

## Rule

Write a failing test before production code.

If you did not watch the test fail, the test is not trusted.

## Flow

1. **RED**: Write one small failing test.
2. **VERIFY RED**: Run it. Confirm it fails for the expected reason.
3. **GREEN**: Write the smallest code to pass.
4. **REFACTOR**: Clean up without changing behavior.

## Use For

- Features
- Bug fixes
- Refactoring
- Behavior changes

## Ask Before Skipping

- Throwaway prototypes
- Generated code

## Done Checklist

- [ ] Test written first
- [ ] Failure observed
- [ ] Minimal code added
- [ ] Tests pass
```

可以利用`skill-creator`来创建skill

## 元数据（Frontmatter） {#frontmatter}

元数据决定Skill能不能被正确发现和触发。一般来说，至少要写清楚：name和description

- name：Skill的标识，主要给系统和人定位使用；
- description：则更像路由说明，告诉Agent什么时候把这个Skill加载进来，也就是什么时候使用。

name硬性要求：

- 最多64个字符
- 只能包含小写字母、数字和连字符
- 不能包含XML标签
- 不能包含保留字，比如anthropic、claude

description更关键：

描述不能太简洁，也不能太多；说清楚2件事

- 这个Skill做什么?
- 在什么场景下需要用它

```markdown
# ✓ 好的：有能力、有场景、有触发词
description: 从 PDF 文件中提取文本和表格、填充表单、合并文档。在处理 PDF 文件或用户提及 PDF、表单、文档提取时使用。

# ✗ 避免：第一人称 + 触发条件不清楚
description: 我可以帮助您处理 PDF 文件

# ✗ 避免：只写能力，不写什么时候用
description: 处理 Excel 文件
```

案例：

```markdown
# Superpowers 的 TDD
name: test-driven-development
description: Use when implementing any feature or bugfix, before writing implementation code

# sanyuan-skills 的 Code Review Expert
name: code-review-expert
description: Expert code review of current git changes with a senior engineer lens. Detects SOLID violations, security risks, and proposes actionable improvements.

# Git 提交助手
description: 通过分析 git diff 生成描述性提交消息。当用户要求帮助编写提交消息或审查暂存更改时使用。
```

## 正文 {#instructions}

正文是Agent真正要读的操作手册。Skill 不是一上来就把全部内容塞进上下文。通常启动时先加载的是元数据，也就是 `name` 和 `description`；只有模型判断这个 Skill 和当前任务相关时，才会继续读取 `SKILL.md` 正文。这个设计本身就是为了省上下文。

写正文时要注意：<strong>上下文窗口是公共资源。不是塞得越多，Agent 表现就越好。上下文越长，模型需要在更多信息里找关键线索，真正重要的规则反而可能被冲淡。</strong>

每写一段，都可以问自己三个问题：

- Agent 真的需要这段解释吗？
- 这是项目里的私有知识，还是通用常识？
- 这段话值不值得占用上下文？

``SKILL.md`  正文最好控制在 500 行以内；如果超过这个长度，就把细节拆到单独文件里，通过渐进式披露的方式让 Agent 按需读取。 `

## 渐进式披露(三层模型) {#progressive-disclosure}

（1）广告层：先让模型知道有这个Skill

启动时通常只加载Skill的元数据，比如name和description。主要用来告诉模型：我是谁，我适合什么场景。

（2）指令层：命中后再读正文

当Agent判断当前任务确实相关时，才读取对应的SKILL.md正文。正文里放流程、规则、边界和关键示例。建议正文尽量控制在500行以内

（3）资源层：执行时再读细节

如果正文里引用了`references/`、`scripts`这类文件，Agent再按需读取或执行。比如只是执行脚本，通常需要把脚本放进上下文；如果要阅读或者修改脚本，那源码才需要进上下文。

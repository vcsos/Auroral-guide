---
title: "一个 AI Agent 怎样完成一轮任务？"
rawTitle: "AI Agent 核心知识全面解析：从基础概念到进阶工作流"
shortTitle: "AI Agent 与执行循环"
dir: "ai"
date: "2026-06-09"
minutes: 9
intro: "深入介绍 AI Agent 的发展演变、核心组成、工具调用、通信协议、Agentic 工作流等核心知识点，覆盖面试高频问题与最佳实践"
author: "Aurora"
license: true
tags:
  - "Agent"
  - "LLM"
  - "工具调用"
series: "rag-and-agent"
seriesOrder: 3
difficulty: "intermediate"
---
## AI Agent 的发展演变? {#evolution}

![时间线从 2022 年对话与提示词，经过函数调用、MCP 和智能体技能，延伸至 2026 年的长期在线数字工作单元。](</assets/articles/AI_Agent/Agent/assets/AIAgent的演变.webp> "AIAgent的演变")

## AI Agent 面临的挑战? {#challenges}

![智能体面临记忆、幻觉、成本、安全和可解释性等挑战，改进方向包括分层记忆与权限隔离。](</assets/articles/AI_Agent/Agent/assets/Agent面临的挑战.webp> "Agent面临的挑战")

## AI Agent 是什么? {#agent}

一个能感知环境、做出决策、执行动作的软件系统。LLM负责理解和决策，工具负责执行，记忆负责保存上下文和历史经验。

`Agent = LLM + Planning + Memory + Tools`

推理与规划(Reasoning / Planning)：用LLM分析当前任务状态，拆目标，决定下一步怎么做。CoT(思维链)提示技术可以让模型逐步推理，减少直接拍脑袋给答案的概率。

记忆：短期记忆通常为上下文历史，用来保持对话连续性；长期记忆一般为外部知识库，如向量数据库或者Graph(知识图谱)。

Tools(工具)：让LLM能真正操作外部世界，比如查数据、调用API、读文件、执行代码。没有工具，Agent很多时候会停留在建议做什么。

Observation：反馈闭环->工具执行后会返回结果，Agent会把这些结果放回上下文,再进入下一轮推理。

![智能体结合语言模型、规划、记忆和工具，在推理、行动与观察之间迭代。](</assets/articles/AI_Agent/Agent/assets/Agent核心架构.webp> "Agent核心架构")

## 什么是 Agent Loop? {#agent-loop}

Agent Loop一轮大概做三件事：让 LLM 推理，调用工具，把工具结果写回上下文。一直循环，直到任务完成或者触发停止条件。

流程：

（1）初始化时加载System Prompt、可用工具列表、用户初始请求

（2）循环迭代——读取上下文，LLM推理决定下一步（调用工具还是直接回复），触发并执行工具，捕获返回结果追加到上下文。

（3）LLM判断任务完成，不再调用工具时退出循环

（4）安全兜底——防止死循环，设置最大迭代轮次上限或Token消耗阈值

![智能体判断目标是否达成，在需要时调用工具、处理观察结果，再进入下一轮判断。](</assets/articles/AI_Agent/Agent/assets/AgentLoop工作流程.webp> "AgentLoop工作流程")

## 做一个 Agent 系统，最少要解决三层？ {#building-blocks}

1. **LLM Call** ：这一层负责模型调用。比如 OpenAI、Anthropic、Hugging Face 的接口差异，流式输出，Token 截断，重试机制，都在这里处理。
2. **Tools Call** ：这一层负责让 LLM 和外部系统交互。Function Calling、MCP、Skills 都可以放在这里看。读写本地文件、网页搜索、代码沙箱、第三方 API 调用，都属于工具能力。
3. **Context Engineering** ：这一层负责管理传给大模型的 Prompt 和上下文。狭义看，它是系统提示词编排。放宽一点，它还包括动态记忆注入、会话状态管理、工具描述动态组装。

能调模型、能用工具、能管上下文，Agent 的能力栈就基本成型了。

![金字塔从底部到顶部依次为模型调用、工具调用和上下文工程。](</assets/articles/AI_Agent/Agent/assets/Agent三层.webp> "Agent三层")

## Tools 注册与调用遵循什么标准格式? {#tool-calls}

Agent想要调用外部工具，需要OpenAI Schema以及MCP

- OpenAI Schema：解决数据格式问题
- MCP：解决通信接入问题

## 数据格式：Function Calling Schema {#function-calling}

结构化描述，用JSON Schema描述工具名称、用途、参数类型、必填字段。模型模型依据描述判断是否需要调用工具以及参数如何填写。

比如查询天气的常用工具。

```json
{
  "type": "function",
  "function": {
    "name": "query_weather",
    "description": "查询指定城市的实时天气或未来几天预报。用于出行建议、穿衣指数、活动安排等场景。不适用于历史气候分析或极端天气预警（请使用专用预警接口）。",
    "parameters": {
      "type": "object",
      "properties": {
        "location": {
          "type": "string",
          "description": "城市名称，支持中文或英文，例如'北京'、'Shanghai'、'东京'"
        },
        "date": {
          "type": "string",
          "description": "查询日期，格式 YYYY-MM-DD，如 2026-06-10。默认为今天，最多可查未来 15 天"
        },
        "forecast_days": {
          "type": "integer",
          "description": "从查询日期起预报的天数，默认 1，最大 7。当 date 不是今天时，forecast_days 会被限制为 1"
        },
        "unit": {
          "type": "string",
          "enum": ["metric", "imperial"],
          "description": "温度单位，metric 为摄氏度，imperial 为华氏度，默认 metric"
        }
      },
      "required": ["location"]
    }
  }
}
```

## Skills {#skills}

定义：Skill像是一份可调用的经验包，把一类任务的执行顺序、约束条件和踩坑记录写下来，让Agent在判断当前任务命中时才把它读进来，而不是启动就全部塞进上下文。

Skills的2种形态

（1）传统Toolkits(黑盒)：把多个原子工具在代码层封装成一个高阶工具，对外只暴露JSON Schema，LLM看不到内部执行路径。推理步骤少、Token消耗低，适合逻辑固定的场景。

（2）Agent Skills(白盒)：以SKILL.md为核心的自然语言指令集。每个Skill是一个独立文件夹：

```latex
.claude/skills/code-reviewer/
├── SKILL.md          ← YAML front-matter + 详细指令
├── scripts/xxx.py    ← 可选：配套脚本
└── reference.md      ← 可选：参考资料
```

SKILL.md分为两部分：前面是轻量元数据，告诉宿主“我是谁、什么时候该用我”；

后面是正文，写具体流程、约束和示例。启动时只读元数据做发现，等LLM判断需要某些Skill，再把完整正文加载进上下文。这种是延迟加载设计。

··········插图·······

## 通信接入：MCP 协议 {#mcp}

MCP解决的是：工具怎么接入宿主程序；MCP 提供了一套基于 JSON-RPC 2.0 的统一通信协议，经常被叫作 AI 领域的 “USB-C 接口”。外部系统通过 MCP Server 暴露能力，宿主程序连接 Server 后，就能自动发现并注册工具。

MCP定义了三类标准原语：

| 原语类型 | 作用 | 例子 |
| --- | --- | --- |
| Tools | LLM 主动调用的函数 | 查询数据库、发送邮件、执行代码 |
| Resources | Agent 按需读取的只读数据 | 本地文件、数据库记录、日志流 |
| Prompts | 可复用的提示词模板 | 代码审查模板、故障报告模板 |

`MCP Server 对外暴露工具时，内部还是会用 JSON Schema 描述参数规范。`

`JSON Schema 是数据格式，MCP 是通信协议层。`

## Agent 核心范式有哪些? {#patterns}

### （1）ReAct {#react}

Reasoning + Acting 模型先推理一步，拿到外部环境反馈，再推理下一步，交替进行。

ReAct的价值：它能根据证据不断修正方向。

ReAct落地时一般需要这几个组件配合：

- 历史上下文，保存推理步骤、执行动作、反馈观察
- 实时环境输入，如系统告警、用户反馈等外部变量
- LLM推理模块，负责逻辑分析和下一步规划
- 工具集与技能库，包括原子工具和Skills
- 反馈观察机制，采集工具响应并追加回上下文

### （2）Plan-and-Execute {#plan-and-execute}

做法：先让LLM制定全局分步计划，再由执行器按步骤完成

问题：计划一旦定下来，执行过程里的动态调整和容错会弱一些，更接近静态工作流。

实际项目中：先用CoT生成全局步骤，再在每个步骤内部嵌入ReAct子循环。这样既有全局结构，也有局部灵活性。

### （3）Reflection {#reflection}

Reflection就是给Agent加上自我纠错能力。不改变模型权重，靠自然语言反馈来强化模型行为。

- Reflexion 框架：任务失败后进行口头反思，把结论存进记忆缓冲区，下次再遇到类似问题时参考。比如代码调试失败后，模型反思出”变量 count 在调用前没初始化”，下一轮就能规避。
- Self-Refine 方法：任务完成后，让模型审查自己的输出，再迭代改进。它通常用来提升回答、代码、文案这类输出质量。
- CRITIC 方法：引入外部工具，比如搜索引擎或代码执行器，对输出做事实验证，再根据验证结果修正。

### （4）Multi-Agent {#multi-agent}

Multi-Agent是多个独立Agent协作完成复杂任务。

每个Agent专注一个角色或职能，类似分工协作

常见模式有两种：

1. **Orchestrator-Subagent 模式** ：这是现在比较主流的形式。编排 Agent 负责全局规划和任务分发，子 Agent 并行或串行执行具体任务，最后汇总输出。
2. **Peer-to-Peer 模式**：Agent 之间平等对话，互相审查，适合需要辩论、评审、验证的任务。

## A2A 协议 {#a2a}

作用：让Agent之间用结构化数据交互,比如带Schema的JSON、XML，或者状态流转指令。A2A协议就是给Agent之间定义接口契约。

## Agentic Workflows {#agentic-workflow}

用工程方法，把推理、工具、记忆、反思、多实体协作编排成流水线

常见的设计模式包括：

1. Reflection——让模型检查自己的工作
2. Tool Use——给 LLM 配网络搜索、代码执行等工具
3. Planning——让模型提出多步计划并执行
4. Multi-agent Collaboration——多个 Agent 协作完成任务

真实项目里，这几个模式很少单独出现。更常见的是混着用。

## 什么是 AI 工作流? {#workflow}

**AI工作流**就是把一个复杂的AI任务拆解成一系列按顺序或按条件执行的自动化步骤，让AI像工厂流水线一样，有序地完成从输入到最终产出的全过程。

AI 工作流的数据结构是有向图（Graph），三个元素：Node（节点）负责执行，Edge（边）负责控制流，State（状态）在节点之间共享上下文。

核心组成：

一个典型的AI工作流通常由两个元素构成：

- **节点**：一个个具体的任务模块。比如：
  - **LLM节点**：负责理解、总结、生成文本
  - **知识库检索节点**：从私有文档中查找相关信息（RAG）
  - **代码节点**：运行Python/JS进行精确计算或数据处理
  - **工具/API节点**：调用搜索引擎、发送邮件、操作数据库等
  - **条件判断节点**：根据结果进行“if-else”的逻辑分叉
- **连线**：定义了节点之间的执行顺序和数据流向，构成了业务逻辑。

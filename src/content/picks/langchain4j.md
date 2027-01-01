---
name: "LangChain4j"
subtitle: "Java 大模型集成工具库"
category: "AI编程"
year: 2026
url: "https://docs.langchain4j.dev/"
summary: "用声明式 AI Services 接口组织多轮记忆、流式对话与本地工具调用，适合快速搭建独立的智能体与工作流实验。"
shareHref: "/picks/langchain4j"
order: 4
hasGuide: true
guide:
  lead: "如果不想强绑定整套 Spring Boot 版本，LangChain4j 是非常轻巧的 Java AI 编排库。用接口注解就能把提示词、聊天记忆和函数调用串起来。"
  steps:
    - title: "01 · 用 AI Services 声明对话接口"
      body: "把提示词模板与入参定义为普通 Java 接口，由框架自动代理调用大模型，业务代码保持干净可读。"
    - title: "02 · 挂载窗口记忆与持久化存储"
      body: "通过 ChatMemoryProvider 为每个会话隔离短期窗口，并把历史消息落盘到 Redis 或关系型数据库，会话断开也能续接。"
    - title: "03 · 注册 @Tool 本地工具与护栏"
      body: "给业务方法加上 @Tool 描述即可让模型按需调用，同时给每轮调用设置最大步数与参数校验，防止循环放大。"
  tips: "调试 Agent 工具调用时，务必把模型发出的原始参数和工具返回值记录到日志，先分清是提示词歧义还是工具接口异常。"
  related:
    - "memory"
    - "agent-basics"
    - "workflow"
  repo: "langchain4j-atguiguV5"
---

如果不想强绑定整套 Spring Boot 版本，LangChain4j 是非常轻巧的 Java AI 编排库。用接口注解就能把提示词、聊天记忆和函数调用串起来。

## 01 · 用 AI Services 声明对话接口

把提示词模板与入参定义为普通 Java 接口，由框架自动代理调用大模型，业务代码保持干净可读。

## 02 · 挂载窗口记忆与持久化存储

通过 ChatMemoryProvider 为每个会话隔离短期窗口，并把历史消息落盘到 Redis 或关系型数据库，会话断开也能续接。

## 03 · 注册 @Tool 本地工具与护栏

给业务方法加上 @Tool 描述即可让模型按需调用，同时给每轮调用设置最大步数与参数校验，防止循环放大。

> 实践提示：调试 Agent 工具调用时，务必把模型发出的原始参数和工具返回值记录到日志，先分清是提示词歧义还是工具接口异常。

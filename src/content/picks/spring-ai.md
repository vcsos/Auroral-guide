---
name: "Spring AI"
subtitle: "Java 生态 AI 应用框架"
category: "AI编程"
year: 2026
url: "https://spring.io/projects/spring-ai"
summary: "把对话模型、向量嵌入与 VectorStore 统一成熟悉的 Spring 抽象。知链睿答里的文档切分与 RAG 链路就跑在它上面。"
shareHref: "/picks/spring-ai"
order: 3
hasGuide: true
guide:
  lead: "在 Java 项目里接入大模型，最麻烦的是不同厂商的 SDK、流式响应和向量库接口各写一套。Spring AI 用统一抽象把这些差异收口，适合直接嵌进现有 Spring Boot 服务。"
  steps:
    - title: "01 · 统一模型调用与流式输出"
      body: "通过 ChatClient 编排系统提示词、上下文与结构化输出，搭配 Spring WebFlux 或 SSE 接口向前端逐字推送回答。"
    - title: "02 · 文档切分与分批向量化"
      body: "先用 TokenTextSplitter 按上下文窗口切分资料，再针对嵌入接口的单次条数上限（例如每批 10 条）分批写入向量库，避免大文档超时。"
    - title: "03 · 对接 pgvector 做相似度检索"
      body: "引入 PgVectorStore 后，可以把原始片段、来源元数据与向量存在同一套 PostgreSQL 里，后续扩展过滤条件和混合检索更顺手。"
  tips: "生产环境不要把整份资料向量化和报告生成塞进同步 HTTP 请求里，建议像知链睿答一样交给 Redis Stream 异步消费并支持失败重试。"
  related:
    - "rag-basics"
    - "sse-websocket"
  project: "interview"
---

在 Java 项目里接入大模型，最麻烦的是不同厂商的 SDK、流式响应和向量库接口各写一套。Spring AI 用统一抽象把这些差异收口，适合直接嵌进现有 Spring Boot 服务。

## 01 · 统一模型调用与流式输出

通过 ChatClient 编排系统提示词、上下文与结构化输出，搭配 Spring WebFlux 或 SSE 接口向前端逐字推送回答。

## 02 · 文档切分与分批向量化

先用 TokenTextSplitter 按上下文窗口切分资料，再针对嵌入接口的单次条数上限（例如每批 10 条）分批写入向量库，避免大文档超时。

## 03 · 对接 pgvector 做相似度检索

引入 PgVectorStore 后，可以把原始片段、来源元数据与向量存在同一套 PostgreSQL 里，后续扩展过滤条件和混合检索更顺手。

> 实践提示：生产环境不要把整份资料向量化和报告生成塞进同步 HTTP 请求里，建议像知链睿答一样交给 Redis Stream 异步消费并支持失败重试。

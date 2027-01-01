---
title: "知链睿答"
type: "智能面试辅助平台"
stack: "Spring AI  /  pgvector  /  Redis Stream"
question: "把面试报告交给后台生成，提交请求先返回。"
posts:
  - "rag-basics"
  - "sse-websocket"
  - "redis-core"
intro: "上传面试资料后，系统会从知识库中找出与问题相关的段落，支持简历分析、模拟面试和报告生成。"
steps:
  - "文档切分"
  - "向量检索"
  - "流式回答"
detail: "TokenTextSplitter 切分文档，DashScope 批量生成向量，pgvector 与 HNSW 检索。Redis Stream 处理异步任务，支持失败重试。"
footStack: "Java 21 · Spring Boot 4 · Spring AI · pgvector · Redis Stream"
order: 1
demo: "interview"
---

做知链睿答时，核心工程取舍集中在异步解耦、批量向量入库和短查询混合检索三条链路。

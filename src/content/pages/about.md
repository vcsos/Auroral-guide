---
title: "关于 Aurora"
description: "我是 Aurora，做 Java 后端开发，也写一些智能体和检索方面的笔记。"
quote: "祝生命一万次暴雨，一万次蝴蝶陨落，一万次山青崛起。"
contactNote: "欢迎交流 Java 后端、RAG 与 AI 应用工程化实践，也欢迎针对文章错漏或开源项目直接沟通。"
toolbox:
  - group: "主力开发"
    items: "Java 21 · Spring Boot · IntelliJ IDEA（代码规范与效率插件）"
    link: "/notes/idea-plugins"
    label: "插件清单"
  - group: "AI 工作流"
    items: "Claude Code · CLAUDE.md · SKILL.md · Spec Coding"
    link: "/notes/claude-md"
    label: "工作流笔记"
  - group: "数据与检索"
    items: "MySQL · PostgreSQL（pgvector）· Redis · Spring AI"
    link: "/notes/rag-basics"
    label: "RAG 实践"
  - group: "版本与构建"
    items: "Git · Maven · 本地字体子集与分片脚本"
    link: "/notes/git"
    label: "Git 笔记"
---

你好，我是 Aurora，做 Java 后端开发，也写一些智能体和检索方面的笔记。

这里留着一篇[计算机网络课程设计](/notes/network-analysis)。当时要用 SNMP 分析网络流量，我用 Java 做界面，也把用 Claude Code 辅助完成这次作业的过程写了下来。

做[知链睿答](/projects/interview)时，向量接口一次最多收 10 条输入。一份面试资料拆开，很容易超过这个数。我得先决定一段留多长，再把切好的片段分批送进去。

这件事我分两处写。想看长文在哪里断开、怎么保留上下文，可以翻[文档切分](/notes/rag-basics#document-splitting)。想知道上传资料后为什么不用一直等，就读[任务提交的异步改造](/projects/interview)。

还有些笔记是为面试整理的。如果你也在复习 Java，可以先看看[集合](/notes/java-collection-questions-01)和[线程池](/notes/java-concurrent-questions-01)。

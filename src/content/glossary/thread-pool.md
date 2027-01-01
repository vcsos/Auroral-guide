---
term: "线程池七大参数"
fullName: "ThreadPoolExecutor Core Config"
category: "java"
summary: "由核心线程数、最大线程数、存活时间、单位、阻塞队列、线程工厂和拒绝策略共同决定调度行为。"
intuition: "核心线程先接活、队列排满再扩临时线程、全满才触发拒绝策略。"
noteHref: "/notes/java-concurrent-questions-01"
noteLabel: "复习并发高频面试题"
order: 14
---

由核心线程数、最大线程数、存活时间、单位、阻塞队列、线程工厂和拒绝策略共同决定调度行为。

> 工程直觉：核心线程先接活、队列排满再扩临时线程、全满才触发拒绝策略。

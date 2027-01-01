---
title: "Redis 面试笔记：为什么快，数据怎么存，缓存何时失效"
rawTitle: "Redis 常见面试题（一）"
shortTitle: "Redis 面试笔记"
dir: "database"
date: "2026-01-01"
minutes: 1
intro: "从 Redis 的速度谈到持久化机制。"
author: "Aurora"
license: false
tags:
  - "Redis"
  - "缓存"
  - "面试题"
series: "mysql-and-redis"
seriesOrder: 4
difficulty: "intermediate"
---
## 一、Redis 为什么快 {#performance}

- 数据存储在内存中，读写延迟低
- 单线程模型避免了线程切换和锁竞争
- IO 多路复用处理大量连接
- 高效的数据结构与渐进式 rehash

## 二、持久化 {#persistence}

### 2.1 RDB 与 AOF {#rdb-aof}

| 方式 | 原理 | 优点 | 缺点 |
| --- | --- | --- | --- |
| RDB | 定时生成数据快照 | 文件小、恢复快 | 可能丢失最后一次快照后的数据 |
| AOF | 追加写命令日志 | 数据更完整 | 文件大、恢复慢 |

Redis 4.0 之后支持混合持久化，兼顾恢复速度与数据完整性。

## 三、缓存穿透、击穿、雪崩 {#cache-failures}

- **穿透**：查询不存在的数据。可用布隆过滤器或缓存空值。
- **击穿**：热点 key 过期瞬间大量请求打到数据库。可用互斥锁或逻辑过期。
- **雪崩**：大量 key 同时过期或 Redis 故障。可加随机过期时间、限流降级和高可用集群。

## 四、总结 {#summary}

回答缓存问题时，要说明业务场景、数据一致性要求和降级策略，而不是只背三个名词。

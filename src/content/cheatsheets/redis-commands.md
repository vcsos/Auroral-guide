---
title: "Redis 核心命令与线上排查速查表"
shortTitle: "Redis 命令速查"
dir: "database"
date: "2027-01-01"
intro: "Redis 常用数据结构命令、过期策略、慢查询与大 Key 线上排查指令汇总。"
tags:
  - "Redis"
  - "缓存"
  - "高并发"
related:
  - "redis-core"
  - "redis-questions-01"
---

## 键空间与过期检查

```bash
# 安全遍历键（线上禁止直接 KEYS *）
SCAN 0 MATCH user:* COUNT 100

# 查看剩余过期时间（秒 / 毫秒）
TTL user:1001
PTTL user:1001

# 查看内存占用与底层编码
MEMORY USAGE user:1001
OBJECT ENCODING user:1001
```

## 高频排查命令

| 目标 | 命令 | 关注点 |
| --- | --- | --- |
| 慢查询日志 | `SLOWLOG GET 10` | 耗时超过 `slowlog-log-slower-than` 的命令 |
| 扫描大 Key | `redis-cli --bigkeys` | 定位异常大的 String/Hash/List/ZSet |
| 内存统计 | `INFO memory` | `used_memory_human`、`mem_fragmentation_ratio` |
| 持久化状态 | `INFO persistence` | 最近一次 RDB/AOF 耗时与状态 |

## 常见缓存问题速记

- **缓存穿透**：查不存在的 key → 布隆过滤器 + 缓存短 TTL 空值。
- **缓存击穿**：热点 key 过期瞬间并发打穿 DB → 互斥锁重建或逻辑过期。
- **缓存雪崩**：大量 key 同时过期 → TTL 加随机抖动 + 多级缓存降级。

---
term: "Cache-Aside"
fullName: "旁路缓存模式"
category: "database"
summary: "读时先查缓存未命中再查库回填；写时先更新数据库再删除缓存。"
intuition: "最稳妥的业务缓存范式：删除缓存比直接更新缓存更能避免并发覆盖脏值。"
noteHref: "/notes/redis-core"
noteLabel: "阅读 Redis 缓存一致性"
order: 7
---

读时先查缓存未命中再查库回填；写时先更新数据库再删除缓存。

> 工程直觉：最稳妥的业务缓存范式：删除缓存比直接更新缓存更能避免并发覆盖脏值。

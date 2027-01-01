---
term: "MVCC"
fullName: "Multi-Version Concurrency Control（多版本并发控制）"
category: "database"
summary: "InnoDB 通过隐藏事务 ID、Undo Log 版本链与 ReadView 实现读写不互相阻塞的快照读。"
intuition: "每个事务看到的是一张拍好的历史快照，读不必等写锁释放。"
noteHref: "/notes/mysql-core"
noteLabel: "阅读 MySQL 事务与 MVCC"
order: 9
---

InnoDB 通过隐藏事务 ID、Undo Log 版本链与 ReadView 实现读写不互相阻塞的快照读。

> 工程直觉：每个事务看到的是一张拍好的历史快照，读不必等写锁释放。

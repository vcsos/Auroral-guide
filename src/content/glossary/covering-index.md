---
term: "覆盖索引"
fullName: "Covering Index"
category: "database"
summary: "查询所需的全部列都已经包含在二级索引中，无需再回表查询聚簇索引。"
intuition: "查目录页就把答案看全了，省去翻正文页的随机 I/O。"
noteHref: "/notes/mysql-core"
noteLabel: "阅读 MySQL 索引优化"
order: 10
---

查询所需的全部列都已经包含在二级索引中，无需再回表查询聚簇索引。

> 工程直觉：查目录页就把答案看全了，省去翻正文页的随机 I/O。

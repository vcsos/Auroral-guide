---
title: "MySQL 面试前再看一遍索引、事务与锁"
rawTitle: "MySQL 常见面试题（一）"
shortTitle: "MySQL 面试笔记"
dir: "database"
date: "2026-01-01"
minutes: 1
intro: "从 B+ 树开始，复习 MySQL 索引的组织方式。"
author: "Aurora"
license: false
tags:
  - "MySQL"
  - "索引"
  - "事务"
  - "面试题"
series: "mysql-and-redis"
seriesOrder: 2
difficulty: "intermediate"
---
## 一、索引 {#indexes}

### 1.1 B+ 树 {#b-plus-tree}

InnoDB 使用 B+ 树作为索引结构：

- 非叶子节点只存键，能容纳更多索引项，树更矮。
- 叶子节点通过链表相连，适合范围查询。
- 聚簇索引的叶子节点存储整行数据；二级索引存储主键值，需要回表。

### 1.2 索引失效 {#index-failure}

常见原因包括：

- 对索引列使用函数或表达式
- 隐式类型转换
- `LIKE '%xxx'` 前置通配符
- 违反最左前缀原则
- 优化器判断全表扫描成本更低

## 二、事务与隔离级别 {#transactions}

| 隔离级别 | 脏读 | 不可重复读 | 幻读 |
| --- | --- | --- | --- |
| READ UNCOMMITTED | 可能 | 可能 | 可能 |
| READ COMMITTED | 否 | 可能 | 可能 |
| REPEATABLE READ | 否 | 否 | InnoDB 下基本避免 |
| SERIALIZABLE | 否 | 否 | 否 |

InnoDB 默认使用 REPEATABLE READ，并通过 MVCC + 间隙锁处理幻读问题。

## 三、锁 {#locks}

- 行锁基于索引实现，索引失效可能退化为表锁。
- `SELECT ... FOR UPDATE` 加排他锁，`LOCK IN SHARE MODE` 加共享锁。
- 死锁可通过统一加锁顺序、缩短事务、查看 `SHOW ENGINE INNODB STATUS` 排查。

## 四、总结 {#summary}

MySQL 面试的核心是「索引为什么快、事务如何保证一致性、锁如何解决并发问题」。

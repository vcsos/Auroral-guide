---
title: "为什么 Redis 删除缓存后还有旧值"
date: "2027-01-01"
tag: "Java 与缓存"
tags:
  - Redis
  - Java
source: "日常排查 · TIL"
issue: "修改权限后，部分用户仍然读到旧权限缓存。"
fix: "在首次删除缓存后增加延迟二次删除，并配合合理 TTL 兜底。"
link: "/notes/redis-core"
label: "回顾 Redis 缓存一致性"
related:
  - redis-core
draft: true
---

## 遇到的问题

修改权限后，部分用户仍然读到旧权限缓存。

## 原因

并发读请求拿到旧数据，写请求随后更新数据库并删掉缓存，读请求再把旧值写回 Redis。

## 解决方法

采用 Cache-Aside 搭配延迟双删，或结合消息队列 / Binlog 异步删缓存。

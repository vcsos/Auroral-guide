---
title: "ArrayList、HashMap 和 ConcurrentHashMap 的取舍"
rawTitle: "Java 集合常见面试题（一）"
shortTitle: "Java 集合面试笔记"
dir: "java"
date: "2026-01-01"
minutes: 1
intro: "比较 ArrayList 与 LinkedList，再看 HashMap 的内部结构。"
author: "Aurora"
license: false
tags:
  - "Java"
  - "集合框架"
  - "面试题"
series: "java-interview-core"
seriesOrder: 2
difficulty: "intermediate"
---
## 一、ArrayList 与 LinkedList {#lists}

- `ArrayList` 基于动态数组，按下标访问是 O(1)，中间插入/删除需要移动元素。
- `LinkedList` 基于双向链表，头尾插入/删除是 O(1)，随机访问是 O(n)。
- 大多数业务场景优先选择 `ArrayList`。

## 二、HashMap {#hashmap}

### 2.1 底层结构 {#structure}

JDK 8 之后，`HashMap` 使用「数组 + 链表 + 红黑树」：

- 数组长度默认为 16，负载因子为 0.75。
- 链表长度达到 8 且数组长度不小于 64 时转为红黑树。
- 红黑树节点数减少到 6 时退回链表。

### 2.2 扩容机制 {#resize}

当元素数量超过「容量 × 负载因子」时触发扩容，容量翻倍，并重新分布元素。JDK 8 通过高位判断减少了重新计算哈希的开销。

## 三、ConcurrentHashMap {#concurrent-hashmap}

`ConcurrentHashMap` 通过 CAS 与 `synchronized` 保证并发安全，避免了对整个容器加锁。它不允许 `null` 键和 `null` 值，避免并发场景下的歧义。

## 四、总结 {#summary}

面试中要能结合数据结构、时间复杂度和并发场景说明选型理由，而不是只背结论。

---
title: "JVM 面试笔记：内存、垃圾回收与类加载"
rawTitle: "JVM 常见面试题（一）"
shortTitle: "JVM 面试笔记"
dir: "java"
date: "2026-01-01"
minutes: 1
intro: "复习 JVM 的内存结构和垃圾回收算法。"
author: "Aurora"
license: false
tags:
  - "Java"
  - "JVM"
  - "垃圾回收"
  - "面试题"
series: "java-interview-core"
seriesOrder: 5
difficulty: "advanced"
---
## 一、JVM 内存结构 {#memory}

JVM 运行时数据区可以分为线程私有和线程共享两部分：

- 线程私有：程序计数器、虚拟机栈、本地方法栈
- 线程共享：堆、方法区（JDK 8 后为元空间）

堆是垃圾回收的主要区域，通常分为新生代和老年代。

## 二、垃圾回收算法 {#garbage-collection}

### 2.1 分代收集 {#generations}

新生代对象存活率低，适合复制算法；老年代对象存活率高，适合标记-整理或标记-清除。

### 2.2 常见收集器 {#collectors}

- Serial / ParNew / Parallel Scavenge
- CMS
- G1
- ZGC / Shenandoah

选择收集器时要综合考虑停顿时间、吞吐量和堆大小。

## 三、类加载机制 {#class-loading}

类加载过程包括加载、验证、准备、解析和初始化。双亲委派模型让核心类由启动类加载器优先加载，避免重复加载和恶意替换。

```java
ClassLoader loader = Thread.currentThread().getContextClassLoader();
Class<?> clazz = loader.loadClass("com.example.Demo");
```

## 四、总结 {#summary}

JVM 题目建议结合「对象从哪里分配、什么时候回收、如何定位问题」来回答，避免只罗列名词。

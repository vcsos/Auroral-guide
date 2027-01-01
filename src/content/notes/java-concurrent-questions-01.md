---
title: "线程走过哪些状态，任务又怎样进入线程池？"
rawTitle: "Java 并发常见面试题（一）"
shortTitle: "线程状态与任务调度"
dir: "java"
date: "2026-01-01"
minutes: 1
intro: "梳理线程生命周期，对比 synchronized 和 Lock。"
author: "Aurora"
license: false
tags:
  - "Java"
  - "并发编程"
  - "线程池"
  - "面试题"
series: "java-interview-core"
seriesOrder: 4
difficulty: "intermediate"
---
## 一、线程的生命周期 {#thread-lifecycle}

线程通常经历新建、就绪、运行、阻塞和终止等状态。`Thread.State` 枚举给出了 JVM 层面的状态定义。

## 二、synchronized 与 Lock {#locks}

### 2.1 synchronized 原理 {#synchronized}

`synchronized` 通过对象监视器（Monitor）实现互斥，JVM 会进行锁升级以降低开销：

1. 偏向锁：同一线程重复进入
2. 轻量级锁：短时间竞争，自旋
3. 重量级锁：竞争激烈时进入阻塞

### 2.2 ReentrantLock {#reentrant-lock}

`ReentrantLock` 基于 AQS 实现，支持公平锁、可中断获取、超时获取和多个条件变量。使用时务必在 `finally` 中释放锁。

```java
ReentrantLock lock = new ReentrantLock();
lock.lock();
try {
    // critical section
} finally {
    lock.unlock();
}
```

## 三、线程池 {#thread-pool}

线程池的核心参数包括核心线程数、最大线程数、空闲存活时间、任务队列和拒绝策略。参数设置要结合任务类型（CPU 密集 / IO 密集）和系统资源。

## 四、总结 {#summary}

并发题的核心是「共享状态 + 执行顺序」。先定位竞态条件，再选择合适的同步手段。

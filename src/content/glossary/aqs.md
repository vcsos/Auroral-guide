---
term: "AQS"
fullName: "AbstractQueuedSynchronizer（抽象队列同步器）"
category: "java"
summary: "Java 并发包的核心基础框架，以 volatile state 与 CLH 双向等待队列构建各类锁与同步器。"
intuition: "ReentrantLock、Semaphore、CountDownLatch 背后的同一套“排队取号机”。"
noteHref: "/notes/java-concurrency"
noteLabel: "阅读 Java 并发编程"
order: 12
---

Java 并发包的核心基础框架，以 volatile state 与 CLH 双向等待队列构建各类锁与同步器。

> 工程直觉：ReentrantLock、Semaphore、CountDownLatch 背后的同一套“排队取号机”。

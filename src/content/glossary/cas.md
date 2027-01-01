---
term: "CAS"
fullName: "Compare-And-Swap（比较并交换）"
category: "java"
summary: "基于 CPU 原子指令的无锁更新原语：只有当内存值等于预期旧值时才写入新值。"
intuition: "乐观地先算好再校验，冲突少时比加互斥锁快得多，但要留意 ABA 和自旋开销。"
noteHref: "/notes/java-concurrency"
noteLabel: "看原子类与无锁机制"
order: 13
---

基于 CPU 原子指令的无锁更新原语：只有当内存值等于预期旧值时才写入新值。

> 工程直觉：乐观地先算好再校验，冲突少时比加互斥锁快得多，但要留意 ABA 和自旋开销。

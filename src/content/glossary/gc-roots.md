---
term: "GC Roots"
fullName: "可达性分析根节点集合"
category: "java"
summary: "JVM 垃圾回收判定对象是否存活的起点，包括栈帧局部变量、静态变量、常量池引用和 JNI 引用。"
intuition: "顺着这些“绳头”往下摸，摸不到的对象就是可以回收的垃圾。"
noteHref: "/notes/jvm-questions-01"
noteLabel: "阅读 JVM 面试精讲"
order: 15
---

JVM 垃圾回收判定对象是否存活的起点，包括栈帧局部变量、静态变量、常量池引用和 JNI 引用。

> 工程直觉：顺着这些“绳头”往下摸，摸不到的对象就是可以回收的垃圾。

---
title: "Java 基础面试笔记：对象、String 与异常"
rawTitle: "Java 基础常见面试题（一）"
shortTitle: "对象、String 与异常"
dir: "java"
date: "2026-01-01"
minutes: 1
intro: "从封装、继承和多态理解 Java 的面向对象机制。"
author: "Aurora"
license: false
tags:
  - "Java"
  - "面试题"
  - "语言基础"
series: "java-interview-core"
seriesOrder: 1
difficulty: "beginner"
---
## 一、面向对象 {#oop}

### 1.1 封装、继承、多态 {#core-concepts}

封装隐藏实现细节，只暴露必要的接口；继承复用父类能力；多态让同一调用在不同对象上表现出不同行为。

```java
interface Shape {
    double area();
}

class Circle implements Shape {
    private final double radius;

    Circle(double radius) {
        this.radius = radius;
    }

    @Override
    public double area() {
        return Math.PI * radius * radius;
    }
}
```

### 1.2 接口与抽象类 {#interfaces}

- 抽象类可以有构造器、成员变量和普通方法。
- 接口更强调能力契约，支持多实现。
- 优先使用组合，谨慎使用继承。

## 二、String {#strings}

### 2.1 String 为什么不可变 {#immutability}

`String` 内部字符数组被 `final` 修饰且不对外暴露，所有修改操作都会返回新对象。不可变带来了线程安全、可缓存哈希值和字符串常量池复用等好处。

### 2.2 String、StringBuilder、StringBuffer {#string-builders}

| 类型 | 可变性 | 线程安全 | 适用场景 |
| --- | --- | --- | --- |
| String | 不可变 | 是 | 少量拼接、常量 |
| StringBuilder | 可变 | 否 | 单线程大量拼接 |
| StringBuffer | 可变 | 是 | 多线程拼接 |

## 三、异常 {#exceptions}

- `Error`：JVM 层面的严重问题，通常不应捕获。
- `Exception`：程序可以处理的异常。
- 受检异常必须显式处理，非受检异常通常来自编程错误。

## 四、总结 {#summary}

基础题的重点不是背结论，而是能说清楚「为什么」以及「在什么场景下适用」。

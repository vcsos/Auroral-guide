---
title: "SSE 和 WebSocket 怎么选？用 Spring Boot 试一遍"
rawTitle: "SSE与WebSocket全面解析：从协议原理到SpringBoot实战"
shortTitle: "SSE 与 WebSocket"
dir: "ai"
date: "2026-06-04"
minutes: 7
intro: "深入解析Server-Sent Events（SSE）和WebSocket两种服务器推送技术的核心原理、协议格式、实现方式及应用场景对比，包含SpringBoot SSE实战代码、背压控制、流式调用优化等工程实践。"
author: "Aurora"
license: true
tags:
  - "SSE"
  - "WebSocket"
  - "流式输出"
difficulty: "intermediate"
---
## 什么是 SSE? {#sse}

SSE是一种基于HTTP的服务器推送技术，允许服务器向客户端单向发送事件流。其中SSE是HTML5标准的一部分，相比传统轮询，延迟更低、资源消耗更少。

SSE特点：
（1）单向通信：服务器向客户端推送数据

（2）自动重连：浏览器断开时会自动尝试重连

（3）文本格式：使用UTF-8编码的文本数据

（4）标准协议：基于HTTP/HTTPS，无需额外协议升级

![SSE 通过 HTTP 向客户端单向推送文本事件，支持自动重连。](</assets/articles/AI_Agent/SSE/assets/SSE概念.webp> "SSE概念")

## 什么是 WebSocket? {#websocket}

WebSocket是一种在TCP连接上进行全双工通信的协议，建议客户端和服务器之间的通信渠道，浏览器和服务器仅需一次握手，二者之间就可以创建持久性的链接，进行双向数据传输。

## SSE 与 WebSocket 区别? {#comparison}

二者都能实现服务端向客户端推送消息。

- SSE基于HTTP协议，不需要特殊协议或者服务器实现，而WebSocket需要单独的服务器来处理协议.
- SSE单向通信,只能由服务端向客户端推送;WebSocket全双工通信，双方可以同时发送和接收信息。
- SSE开发成本低，实现简单，无需引入其他组件；WebSocket传输数据需要做二次解析.
- SSE默认支持断线重连；WebSocket则要自己实现
- SSE指传输文本消息,二进制数据要经过编码后传送；WebSocket默认支持传送二进制.

| 特性 | SSE | WebSocket |
| --- | --- | --- |
| 协议 | 基于 HTTP | 独立协议 |
| 通信方向 | 服务端→客户端（单向） | 双向通信 |
| 实现复杂度 | 简单 | 复杂 |
| 浏览器支持 | 所有现代浏览器 | 所有现代浏览器 |
| 适用场景 | 服务端推送 | 实时聊天、游戏 |

![SSE 用于单向推送，WebSocket 支持双向实时通信。](</assets/articles/AI_Agent/SSE/assets/WebSocket与SSE.webp> "WebSocket与SSE")

## SSE 协议格式? {#event-format}

SSE是一组基于UTF-8编码的纯文本流。每个事件（Message）由一行或多行设置组成，最后必须以一个空格（两个换行符 \n \n)作为该事件的结束标志。

```latex
data: 第一行内容
data: 第二行内容
data: 第三行内容

id: 事件ID
event: 自定义事件类型
retry: 3000

data: 下一个事件
```

data：具体的业务数据。若有多行，自动拼接。

event：自定义事件类型（默认message）

id：事件ID，用于断线重连后恢复

retry：告诉客户端如果连接掉线，等待多好毫秒后再尝试重连

\n\n：事件分隔符（两个换行符分隔不同事件）

## SpringBoot SSE 实现? {#spring-boot-sse}

项目采用WebMVC+Reactor混合模式：依赖`spring-boot-starter-webmvc`,通过Spring AI传递依赖的reactor-core使用Flux做SSE输出。

```latex
WebMVC vs WebFlux：WebFlux 是完全响应式的非阻塞架构，而 WebMVC + Flux 只是在 Controller 层使用响应式类型做 SSE 输出，底层仍是阻塞式 Servlet 模型。对于 AI 流式输出场景，这种混合模式已足够使用。
```

基础用法：

```java
/**
 * SSE (Server-Sent Events) 流式数据推送接口
 * 
 * 功能说明：
 * - 每500毫秒向客户端推送一条消息
 * - 采用事件流格式，客户端可以实时接收服务端推送的数据
 * - 适用于实时通知、进度更新、股票行情等场景
 * 
 * 技术要点：
 * 1. 使用 MediaType.TEXT_EVENT_STREAM_VALUE 指定 SSE 协议
 * 2. 返回 Flux 响应式流，支持背压和异步处理
 * 3. 消息格式遵循 SSE 规范：每条消息以 "data: " 开头，以 "\n\n" 结尾
 */
@GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
//MediaType.TEXT_EVENT_STREAM_VALUE声明响应类型为SSE事件流
public Flux<String> streamData() {
    // 创建一个定时器流，每隔500毫秒发射一个递增的序列号（从0开始）
    // Flux.interval() 是响应式编程中的定时器操作符
    // Duration.ofMillis(500) 表示每500毫秒触发一次
    return Flux.interval(Duration.ofMillis(500))
        
        // map 操作符：将每个序列号转换为 SSE 格式的字符串
        // seq 参数是 interval 发射的 Long 类型序列号（0, 1, 2, 3...）
        .map(seq -> 
            // SSE 协议标准格式：
            // - "data: " 是 SSE 的字段标识符，表示数据内容
            // - "消息 " + seq 拼接实际要发送的内容
            // - "\n\n" 是 SSE 的消息分隔符，表示一条完整消息的结束
            //   （第一个 \n 结束当前行，第二个 \n 表示消息体结束）
            "data: 消息 " + seq + "\n\n"
        );
    
    // 完整的消息流示例：
    // data: 消息 0
    //
    // data: 消息 1
    //
    // data: 消息 2
    //
    // ...（持续发送，直到客户端断开连接或服务端取消订阅）
}
```

手动拼接 `data:` 前缀和 `\n\n` 分隔符容易出错。Spring 提供了 `ServerSentEvent<T>` 包装类，自动处理格式:

```java
@GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
public Flux<ServerSentEvent<String>> streamData() {
    return Flux.interval(Duration.ofMillis(500))
        .map(seq -> ServerSentEvent.<String>builder()
            .id(String.valueOf(seq))           // 事件 ID
            .event("custom-event")              // 自定义事件类型
            .data("消息 " + seq)                // 事件数据
            .retry(3000L)                       // 重连间隔
            .build());
}
```

## SpringAI 流式调用 {#spring-ai-stream}

在实际项目中，流式数据的源头是 Spring AI 的 `ChatClient`。它提供了流式调用接口，返回的 `Flux<String>` 可以直接作为 SSE 响应：

```java
Flux<String> responseFlux = chatClient.prompt()
    .system(systemPrompt)
    .user(userPrompt)
    .stream()  // 关键：使用 stream() 方法启用流式输出
    .content();
```

**流式调用特点**：

- 响应式编程：返回 `Flux<String>`，支持背压控制。
- 增量返回：每个 token 立即返回，不等待完整生成。
- 可配置重试策略和超时时间。

## 实际项目中 SSE 格式转义处理 {#escaping}

SSE协议用`\n\n`做事件分隔符，而AI生成的回答里包含换行符，因此需要处理。

后端转义实现：

```java
.map(chunk -> ServerSentEvent.<String>builder()
    .data(chunk.replace("\n", "\\n").replace("\r", "\\r"))
    .build())
```

前端反向转义：

```typescript
const text = chunk.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
```

## 实际项目中错误与性能优化 {#error-handling}

流式输出还有三个工程层面的挑战：超时控制、线程占用和 LLM 调用的重试策略。

（1）超时控制

```java
return responseFlux
    .timeout(Duration.ofSeconds(30))
    .onErrorResume(TimeoutException.class, e -> {
        log.error("流式输出超时", e);
        return Flux.just("【错误】回答生成超时，请缩短问题或稍后重试。");
    });
```

（2）背压控制

背压控制是一种**流量调节机制**，当数据生产者的速度远超消费者的处理能力时，通过反馈机制让生产者"减速"，避免系统崩溃。

在 WebMVC + Reactor 混合模式下，`Flux` 的背压机制仍然有效，可以控制数据流速度：

```java
Flux<String> responseFlux = chatClient.prompt()
    .stream()
    .content()
    .onBackpressureBuffer();  // 缓冲背压
```

虽然 Reactor 的背压机制可用，但 WebMVC 底层仍是阻塞式 Servlet 线程模型，连接数受限于 Servlet 容器的线程池配置（如 Tomcat 的 `server.tomcat.threads.max`）

Servlet 容器配置：
项目使用虚拟线程（Java 21+），无需担心 SSE 长连接占用线程池

```java
spring:
  threads:
    virtual:
      enabled: true  # 启用虚拟线程
```

<strong>为什么不用 WebFlux？</strong>

虚拟线程只需一行配置，无需重写代码；而 WebFlux 需要将 JPA 换成 R2DBC，改造成本极高。对于 I/O 密集型的 AI 应用，虚拟线程是更务实的选择。

（3）超时设置

LLM 调用超时**不要靠 Spring AI 的内置配置去管**

```yml
spring:
  ai:
    retry:
      max-attempts: 1     # 显式关掉自动重试，避免重试和业务层失败处理打架
      on-client-errors: false
```

具体的“调用级别超时”，本项目走的是 Reactor 的 `.timeout(Duration)`——粒度细、和流式输出语义贴合：

```java
return chatClient.prompt()
    .system(systemPrompt).user(userPrompt)
    .stream().content()
    .timeout(Duration.ofSeconds(30))                 // 单次流式调用 30 秒上限
    .onErrorResume(TimeoutException.class, e -> {
        log.error("流式输出超时", e);
        return Flux.just("【错误】回答生成超时，请缩短问题或稍后重试。");
    });
```

## SSE 格式规范 {#specification}

| 规范项 | 说明 | 项目实践 |
| --- | --- | --- |
| **数据转义** | `data` 字段内的原始数据若包含 `\n`，必须转义为 `\\n` | RAG 聊天使用 `chunk.replace("\\n", "\\\\n")` 转义 |
| **事件定界** | 严格使用 `\n\n`（双换行）作为每个事件块的结束标志 | 使用 `ServerSentEvent` 自动处理 |
| **字符编码** | 强制使用 UTF-8 | Spring Boot 默认使用 UTF-8 |
| **心跳机制** | 每隔 15-30 秒发送冒号开头的注释行（如 `: heartbeat\n\n`） | 本项目暂未实现，生产环境建议添加 |

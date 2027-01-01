---
title: "计算机网络课程设计：用 Claude Code 和 Java 做 SNMP 流量分析"
rawTitle: "利用ClaudeCode实现网络流量分析(计算机网络课程设计)"
shortTitle: "SNMP 流量分析"
dir: "ai"
date: "2026-06-03"
minutes: 2
intro: " 利用ClaudeCode实现网络流量分析(计算机网络课程设计),包括对于Skill.md绘图的安装,Java编程实现GUI界面"
author: "Aurora"
license: true
tags:
  - "Claude Code"
  - "计算机网络"
  - "SNMP"
  - "Java"
series: "ai-coding-workflow"
seriesOrder: 3
difficulty: "intermediate"
---
## 导读 {#intro}

一.任务要求

```markdown
【设计目的】

加深对 SNMP 协议的理解，设计实现 SNMP 的部分过程。

【设计任务】

通过 SNMP 协议，实现对于网络流量的分析。

【设计要求】

Windows NT （或以上）环境下运行，程序应在 1 台 PC 上运行，应在以太网环境下运行。

【设计功能】

• 对于收到、发出的 TCP 、 UDP 、 IP 包统计个数；
• 导入整个 MIB 库到程序中 。
• 自己构造 SNMP 包，实现 用户界面来扩充 MIB 。 运行比较长的一段时间，能够比较流量变化。
• 以上几个功能应可视。要求界面。

【设计提交】

• 提交所有源代码。并可编译执行；
• 课程设计报告文档：

文档应包括原理概述，程序详细设计说明及收获建议部分，其中详细说明应包括程序流程，主要数据结构及主要函数说明。并需附上程序代码文件说明，既各个代码文件的用途。

例：（在 VC 环境下）文件 link.h ，用于描述联路结构。

【设计评分】

• 最高分：优秀

• 原代码是否可运行；

• 文档是否完备,清晰；

• 文档与程序代码是否一致；

• 程序容错性，健壮性；

【设计参考】

• 支持 SNMP 协议的操作系统；

• 查找 Windows 的 API 函数（提示： SNMP 部分），找出相应的函数及所需配置；

• 经过一定的时间间隔（例如： 1 sec ），更新显示内容；

• 思考比较用 socket 的函数（可以是在 linux 或者 unix下使用的 socket）分析包的方法得到的数据和用SNMP方法得到数据的不同之处。同时，在程序开发中应该注意系统的配置。部分同学程序运行不通过可能是系统配置的问题，具体请查看操作系统的相关技术书籍资料；注意：snmp.rar 是一些现有的工具和源代码。有兴趣的同学可以参考，更多的文献资料可以在网上查找。
```

![流量分析界面用折线展示数据包数量变化，并用柱状图展示各类协议的分布。](</assets/articles/ClaudeCode/Claude002/assets/流量分析.webp> "流量分析")

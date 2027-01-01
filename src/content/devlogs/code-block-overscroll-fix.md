---
title: "鼠标移到代码上，文章就滚不动了"
date: "2026-12-28"
tag: "前端与工具"
tags: ["CSS", "阅读体验"]
source: "Aurora · 阅读页"
issue: "一段 Markdown 明明没有纵向滚动条，滚轮却在这里停住了。排查时发现，代码块和弹窗共用了 overscroll-behavior: contain。"
fix: "把限制留给横向滚动，纵向改回 auto。表格也一起检查了。现在鼠标停在示例上，仍然可以往下读。"
link: "/notes/agent-skills#frontmatter"
label: "去看这段 Markdown"
related: ["agent-skills"]
---

## 遇到的问题

一段 Markdown 明明没有纵向滚动条，滚轮却在这里停住了。排查时发现，代码块和弹窗共用了 `overscroll-behavior: contain`。

## 解决方法

把限制留给横向滚动（`overscroll-behavior-x: contain`），纵向改回 `overscroll-behavior-y: auto`。表格也一起检查了，现在鼠标停在示例上仍然可以顺畅往下读。

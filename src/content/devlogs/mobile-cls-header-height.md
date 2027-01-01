---
title: "为什么手机端首屏 CLS 会飙到 0.999？"
date: "2026-12-31"
tag: "前端与工具"
tags: ["CLS", "性能优化", "CSS"]
source: "Aurora · 版面稳定"
issue: "实测加载性能时发现页面首屏出现整屏下跳。排查后定位到空 header 在脚本挂载前高度只有 1 px，渲染导航栏瞬间把正文和页脚整块往下推了 64–76 px。"
fix: "给顶栏预留 min-height: var(--bar)，并为无衬线和宋体补充度量对齐的本地回退族（ascent/descent-override）。即使人为延迟 350 ms 加载字体，首页与文章页 CLS 也压到了 0.00005 以内。"
link: "/notes/rag-basics"
label: "打开文章体验加载"
related: ["rag-basics"]
---

## 遇到的问题

实测加载性能时发现页面首屏出现整屏下跳。排查后定位到空 header 在脚本挂载前高度只有 1 px，渲染导航栏瞬间把正文和页脚整块往下推了 64–76 px。

## 解决方法

给顶栏预留 `min-height: var(--bar)`，并为无衬线和宋体补充度量对齐的本地回退族（`ascent-override` / `descent-override`）。即使人为延迟 350 ms 加载字体，首页与文章页 CLS 也压到了 0.00005 以内。

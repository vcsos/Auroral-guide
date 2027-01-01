---
term: "延迟双删"
fullName: "Delayed Double Delete"
category: "database"
summary: "写库后先删一次缓存，间隔短暂窗口（如 300–500 ms）后再删一次，清除并发读回填的旧值。"
intuition: "专门兜底“旧读请求卡在写库之后才写回缓存”的极端并发时序。"
noteHref: "/labs#lab-redis"
noteLabel: "在交互实验中演练"
order: 8
---

写库后先删一次缓存，间隔短暂窗口（如 300–500 ms）后再删一次，清除并发读回填的旧值。

> 工程直觉：专门兜底“旧读请求卡在写库之后才写回缓存”的极端并发时序。

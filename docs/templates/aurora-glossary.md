---
term: "Rerank"
fullName: "Cross-Encoder Re-ranking（精排重排序）"
category: "ai"
summary: "在向量初筛召回候选文档后，使用交叉编码器对问题与每个片段联合打分并重新排序。"
intuition: "相当于先用目录快速筛出 20 页，再逐页精读挑出最贴题的 3 段。"
noteHref: "/notes/rag-basics"
noteLabel: "阅读 RAG 召回与排序"
order: 50
draft: true
---

在向量初筛召回候选文档后，使用交叉编码器对问题与每个片段联合打分并重新排序。

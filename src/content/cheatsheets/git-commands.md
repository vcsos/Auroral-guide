---
title: "Git 常用命令速查表"
shortTitle: "Git 命令速查"
dir: "tools"
date: "2027-01-01"
intro: "日常开发高频 Git 提交、分支切换、历史排查、撤销回退与暂存命令速查。"
tags:
  - "Git"
  - "版本控制"
  - "开发工具"
related:
  - "git"
---

## 查看状态与提交历史

```bash
git status --short --branch
git log -n 10 --oneline --graph
git log -n 5 --oneline -- src/pages/index.astro
git show <commit> --stat
```

## 暂存、修改与撤销

| 场景 | 命令 | 说明 |
| --- | --- | --- |
| 取消已暂存文件 | `git restore --staged <file>` | 保留工作区修改 |
| 放弃工作区修改 | `git restore <file>` | 覆盖为最近一次提交内容 |
| 修正最近一次提交信息 | `git commit --amend` | 仅限未推送的本地提交 |
| 临时保存现场 | `git stash push -m "备注"` | 用 `git stash pop` 恢复 |

## 分支与同步

```bash
git switch -c feat/my-change
git fetch origin
git rebase origin/main
git branch -d feat/my-change
```

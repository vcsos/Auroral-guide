---
title: "Git 入门：一次修改怎样进入版本库"
rawTitle: "Git 核心概念总结"
shortTitle: "Git 与版本控制"
dir: "tools"
date: "2026-06-18"
minutes: 7
intro: "全面梳理 Git 版本控制系统的核心知识，涵盖本地/集中式/分布式版本控制演进、Git 快照存储模型、三种工作状态、基本操作流程、分支管理及远程仓库使用，附学习资料推荐。"
author: "Aurora"
license: true
tags:
  - "Git"
  - "版本控制"
  - "开发工具"
difficulty: "beginner"
---
## 一. 版本控制 {#version-control}

### 1.1 什么是版本控制? {#definition}

版本控制是一种记录一个或若干文件内容变化，以便将来查阅特定版本修订情况的系统。 除了项目源代码，你可以对任何类型的文件进行版本控制。

### 1.2 为什么需要版本控制? {#benefits}

我们可以通过版本控制将文件回溯到之前的状态，甚至将整个项目都回退到过去某个时间节点的状态，还能看出是谁修改了文件，在哪里修改，修改了什么内容。，从而找出问题所在。

### 1.3 本地版本控制 {#local-vcs}

许多人习惯用复制整个项目目录的方式来保存不同的版本，或许还会改名加上备份时间以示区别。 这么做唯一的好处就是简单，但是特别容易犯错。 有时候会混淆所在的工作目录，一不小心会写错文件或者覆盖意想外的文件。

为了解决这个问题，人们很久以前就开发了许多种本地版本控制系统，大多都是采用某种简单的数据库来记录文件的历次更新差异。

![文件从本机的版本数据库中检出，历史版本保留在同一台电脑上。](</assets/articles/Tools/assets/本地版本控制.webp> "本地版本控制")

### 1.4 集中化版本控制系统 {#centralized-vcs}

接下来人们又遇到一个问题，如何让在不同系统上的开发者协同工作？ 于是，集中化的版本控制系统（Centralized Version Control Systems，简称 CVCS）应运而生。

这类系统(CVS,Subversion)，都有一个单一的集中管理的服务器，保存所有文件的修订版本，而协同工作的人们都通过客户端连到这台服务器，取出最新的文件或者提交更新。 多年以来，这已成为版本控制系统的标准做法。

![三名开发者共用一个集中式仓库。](</assets/articles/Tools/assets/集中化版本控制.webp> "集中化版本控制")

缺点：

- 中央服务器的单点故障：若宕机一小时，那么在一小时内，谁都无法提交更新，也就无法协同工作。
且如果中心数据库所在的磁盘发送损坏，又没有做恰当备份，那将会丢失所有数据
- 必须联网才能工作

### 1.5 分布式版本控制系统 {#distributed-vcs}

客户端并不只提取最新版本的文件快照， 而是把代码仓库完整地镜像下来，包括完整的历史记录。

这么一来，任何一处协同工作用的服务器发生故障，事后都可以用任何一个镜像出来的本地仓库恢复。 因为每一次的克隆操作，实际上都是一次对代码仓库的完整备份。

![两台开发机和服务器各自保存包含全部历史的版本库，并可相互同步。](</assets/articles/Tools/assets/分布式版本控制系统.webp> "分布式版本控制系统")

分布式版本控制系统可以不用联网就可以工作，因为每个人的电脑上都是完整的版本库，当你修改了某个文件后，你只需要将自己的修改推送给别人就可以了。但是，在实际使用分布式版本控制系统的时候，很少会直接进行推送修改，而是使用一台充当“中央服务器”的东西。这个服务器的作用仅仅是用来方便“交换”大家的修改，没有它大家也一样干活，只是交换修改不方便而已。

## 二. 认识 Git {#git-basics}

### 2.1 Git与其他版本管理系统的区别 {#snapshots}

主要差别：对待数据的方式

Git采用的是直接记录快照的方式，而非差异比较。

大部分的版本控制系统都是以文件变更的方式存储信息，这些系统将它们保存的信息看作是一组基本文件和每个文件随时间逐步累积的差异。

原理：每当我们提交更新一个文件后，系统都会记录这个文件做了哪些更新，以增量符号Δ(Delta)表示。

![对比三个文件在五个版本中的差异，箭头标注每次有变更的文件。](</assets/articles/Tools/assets/Git原理.webp> "Git原理")

Git对待或保存数据方式：将数据看作对小型文件系统的一组快照。每次提交更新或在Git中保持项目状态，它主要对当时的全部文件制作一个快照并保存快照的索引。

当然为了高效，如果文件没有修改，Git不再重新存储该文件，而是只保留一个链接指向之前存储的文件。git对待数据很像是一个快照流。

![五次提交中，Git 为变化的文件生成新版本，未变化的文件引用以前的版本。](</assets/articles/Tools/assets/快照.webp> "快照")

### 2.2 Git的三种状态 {#file-states}

- 已提交（committed）：数据已经安全的保存在本地数据库中
- 已修改（modified）：已修改表示修改了文件，但还没保存到数据库中
- 已暂存（staged）：表示对一个已修改文件的当前版本做了标记，使之包含在下次提交的快照中

Git项目的三个工作区域的概念：Git仓库(.git directory)、工作目录（Working Directory）、暂存区域（Staging Area）

### 2.3 Git 工作流程 {#workflow}

- 在工作目录中修改文件
- 暂存文件，将文件的快照放入暂存区域
- 提交更新，找到暂存区域的文件，将快照永久性存储到Git仓库目录

## 三. Git 使用入门 {#getting-started}

### 3.1 获取 Git 仓库 {#get-repository}

- 在现有目录中初始化仓库：进入项目目录运行`git init`命令，会创建一个名为`.git的子目录`
- 从服务器克隆现有Git仓库：`git clone [url]`，

### 3.2 记录每次更新到仓库 {#record-changes}

1. **检测当前文件状态** : `git status`
2. <strong>提出更改（把它们添加到暂存区）</strong>：`git add filename`（针对特定文件）、`git add .`（当前目录下所有改动）、`git add *.txt`（支持通配符，所有 `.txt` 文件）。
3. **忽略文件**：`.gitignore` 文件
4. **提交更新**：`git commit -m "代码提交信息"`。每次准备提交前，先用 `git status` 看一下是否都已暂存。
5. **跳过使用暂存区域更新的方式**：`git commit -a -m "代码提交信息"`。`git commit` 加上 `-a` 选项，Git 会自动把所有已经跟踪过的文件暂存起来一并提交，从而跳过 `git add` 步骤。
6. **移除文件**：`git rm filename` （从暂存区域移除，然后提交。）
7. **对文件重命名**：`git mv README.md README`(这个命令相当于`mv README.md README`、`git rm README.md`、`git add README` 这三条命令的集合)

### 3.3 一个好的Git提交消息 {#commit-message}

案例:

```latex
feat(auth): 新增基于 JWT 的用户登录认证接口

为了提升 API 的安全性并实现无状态会话管理，引入 JWT（JSON Web Token）替代原有的 Session 机制。
本次提交新增了登录接口 /api/auth/login，用户验证成功后服务端返回包含用户 ID 和角色信息的 token，
后续请求需在 Header 中携带该 token 进行身份校验。

相关改动：
- 新增 JwtTokenUtil 工具类（生成与解析 token）
- 新增 JwtAuthenticationFilter 过滤器（拦截请求并校验 token 有效性）
- 新增 AuthController 及 login 方法
- 在 application.yml 中添加 jwt.secret 和 jwt.expiration 配置项

注意：此改动未影响现有业务接口，旧接口暂未强制要求 token，后续迭代会逐步迁移。
```

1.查看提交历史

只看某个人的提交记录

```shell
git log --author=bob
```

2.撤销操作

有时候我们提交完了才发现漏掉了几个文件没有添加，或者提交信息写错了。 此时，可以运行带有 `--amend` 选项的提交命令尝试重新提交：

```shell
git commit --amend
```

3.取消暂存的文件

```shell
git restore --staged filename
```

4.撤消对文件的修改：

```shell
git restore filename
```

5.创建一个名字叫做 test 的分支

```shell
git branch test
```

6.切换当前分支到 `test`

```shell
git switch test
```

可以直接这样创建分支并切换过去：

```shell
git switch -c feature_x
```

7.切换到主分支

```shell
git switch main
```

8.合并分支(可能会有冲突)

```shell
git merge test
```

9.把新建的分支删掉

```shell
git branch -d feature_x
```

10.将分支推送到远端仓库（推送成功后其他人可见）：

```shell
git push origin feature_x
```

参考文献:

[1. Git入门图文教程(1.5W字40图)🔥🔥--深入浅出、图文并茂 - 安木夕 - 博客园](https://www.cnblogs.com/anding/p/16987769.html)

[2. Git 核心概念总结 | JavaGuide](https://javaguide.cn/tools/git/git-intro.html)

[3. 图解Git](https://marklodato.github.io/visual-git-guide/index-zh-cn.html)

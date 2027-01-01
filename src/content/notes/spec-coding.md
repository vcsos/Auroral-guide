---
title: "把需求写进 Spec，再对照清单验收"
rawTitle: "Spec Coding：规范驱动编程核心实践"
shortTitle: "Spec Coding"
dir: "ai"
date: "2026-06-10"
minutes: 9
intro: "深入解析 Spec Coding 的概念、步骤、原则与落地方法，涵盖大型项目 Spec 组织、AI 任务执行、三色标签和完成自检清单等实操内容。"
author: "Aurora"
license: true
tags:
  - "Spec Coding"
  - "Claude Code"
  - "AI 编程"
series: "ai-coding-workflow"
seriesOrder: 2
difficulty: "intermediate"
---
## 什么是 Spec Coding? {#spec-coding}

SpecCoding：规范驱动编程。`先把规范写清楚,再让AI干活`；Spec实际上就是一份AI能照着执行的技术约定。接口、数据结构、错误编码、边界条件、安全要求、技术栈限制以及哪些操作不允许碰，都要写在里面。

Spec Coding（也称 SDD - Spec-Driven Development，规范驱动开发）是一种**以规范文档作为开发核心产物**的方法论。核心思想是：**在写代码之前，先写规格文档**。

![规范驱动编程先明确接口、数据结构、错误处理、边界、安全及技术栈约束。](</assets/articles/ClaudeCode/Spec001/assets/spec.webp> "spec")

## Spec 步骤? {#steps}

一般Spec Coding会被拆为四步：Specify、Plan、Tasks、Implement

| 阶段 | 干什么 | 产出 | 关键动作 |
| --- | --- | --- | --- |
| **Specify** | 产品定义 | `requirements.md` | 明确功能、用户、痛点，定“做什么” |
| **Plan** | 技术规划 | `design.md` | 定技术栈、架构、契约，定“怎么做” |
| **Tasks** | 任务拆解 | `tasks.md` | 拆成原子任务，写验收标准 |
| **Implement** | AI 执行 | - | AI 按 Spec 干活，人验收 |

核心：先写清楚怎么写，再写清楚怎么做，然后拆任务，最后交给AI执行。

![规范驱动编程的四步为明确需求、规划方案、拆分任务、实施开发。](</assets/articles/ClaudeCode/Spec001/assets/Spec步骤.webp> "Spec步骤")

### （1）Specify：先搞清楚做什么 {#specify}

文件名一般是`requirements.md`或者`spec.md`，这一步向写产品需求文档，但面向的使用对象是AI，所以不能只写方向，还要把`边界`写出来。

### （2）Plan：敲定技术方案 {#plan}

文件名一般是`design.md`或`plan.md`,可以不用写得特别重,但是关键约束要先定下来

```markdown
## 技术栈

- 语言: Java 17 (LTS)
- 框架: Spring Boot 3.2.x
- 数据库: PostgreSQL 16
- 缓存: Redis 7.x

## 架构设计

- 分层: Controller → Service → Repository
- 通信: REST API + gRPC（内部服务）
- 部署: Docker + Kubernetes

## 接口约定

- API 规范: OpenAPI 3.0
- 错误码: 统一格式 {"code": "USER_NOT_FOUND", "message": "..."}
- 日志格式: JSON，必须包含 trace_id
```

说到底design.md主要是为了减少AI自己补充设定。要把技术栈、接口格式、错误码、日志、并发、安全这些规则提前写好。

### （3）Tasks：任务要小到能验收 {#tasks}

文件名一般是`task.md`,让一个Task对应一个API、一张表的核心操作，或者一个能独立验收的小功能。

比如用户登录接口：

```markdown
### Task-002: 用户登录接口

**描述**：实现用户登录功能，验证邮箱与密码，签发 JWT 访问令牌，并更新用户最后登录时间。

**验收标准**：

- [ ] `POST /api/v1/auth/login` 成功时返回 `200`
- [ ] 密码使用 `bcrypt.compare` 进行验证
- [ ] 邮箱不存在时返回 `401`，消息体含 `{"error": "Invalid credentials"}`
- [ ] 密码错误时返回 `401`，消息体含 `{"error": "Invalid credentials"}`
- [ ] 返回体必须包含 `access_token`、`token_type`（值为 `"Bearer"`）、`expires_in`（单位秒）
- [ ] 登录成功后更新数据库中的 `last_login_at` 字段
- [ ] 请求体校验：`email` 必须是合法邮箱格式，`password` 长度至少 6 位
- [ ] 分支覆盖率（branch coverage）不低于 80%

**预估工时**：1.5h
```

注意：`保证安全、代码优雅、性能要好，这种话写了跟没写差不多，AI 不知道你心里的安全到底指什么，优雅要优雅到什么程度。`

### （4）Implement：让AI干活 {#implement}

提示词直接把相关的Spec塞进去就行：

```markdown
请根据以下 Spec 实现 Task-002。

需求说明：
[粘贴 requirements.md 相关段落]

技术约束：
[粘贴 design.md 相关段落]

任务验收标准：
[粘贴 tasks.md 里的 Task-001]
```

注意：`不要把所有Spec一股脑塞进上下文`

单次会话，优先可以放以下三类：

- 全局约束，如代码风格、错误码格式、日志规范；
- 当前任务的需求说明
- 当前任务的验收标准

其余内容按照需求补充。

## 三条原则 {#principles}

（1）约定写进文档，不要只写在聊天里。聊天记录下次很可能接不上，文档才是可以复用的上下文；

（2）验收标准能量化就是量化。“高性能”无法验收，QPS>1000、P35<200ms才能验收；

（3）Spec要进Git，跟着代码一起走。代码变了，Spec也要改；

![把约定写入文档，使用可量化的验收标准，并将规范和代码一同纳入 Git 管理。](</assets/articles/ClaudeCode/Spec001/assets/三条原则.webp> "三条原则")

## Spec 放在什么地方? {#file-location}

Spec写完后，应该放在哪里才能让AI自动读到？

| 工具 | 规范文件位置 | 作用域 | 加载方式 |
| --- | --- | --- | --- |
| **Cursor** | `.cursor/rules/*.mdc`（新版）或 `.cursorrules`（旧版） | 项目级 / 全局 | 新版支持 frontmatter，可设 Always apply 或按文件 glob 自动附加 |
| **Claude Code** | `CLAUDE.md`（根目录和子目录均可） | 项目级 / 目录级 | 进入目录自动加载 |

其中哪些Spec每次都要注入，哪些按需带上？

必须注入：

- 技术栈：版本和关键库写明，比如Java21+PsotgreSQL14
- 代码风格：贴一段150-200行的示例代码，展示命名、错误处理、注释、返回格式。不要只写抽象原则，一段参考实现更有效果
- 边界条件：用三色标签划清楚什么能做、什么要问、什么绝不能碰

`这些放工具的always-on规则文件中,每次会话自动注入`

按需注入:

- 项目愿景：一两句话说清为什么做这个项目，比如“把用户注册，用JWT实现重写”。新任务开始时带一次就行。
- 命令清单：列出build、test、run命令，比如make build、go test等。有执行任务时带上。
- 目录结构：树状图说清代码、测试、文档分别放在哪里。涉及新增文件时才需说明
- Git规范：分支名、commit message、PR要求。涉及Git操作时带上。

## 三色标签 {#labels}

作用：AI能干什么，不能干什么

三个标签，三种权限：

- ✅ <strong>Always（自动执行）</strong>：代码检查、测试、格式化这些，AI 自己拍板就行。比如提交前自动跑 `make lint`。
- ⚠️ <strong>Ask first（需确认）</strong>：可能影响其他模块的变更，AI 出方案等你审。改数据库索引、改 API 路由这种就属于这类。
- 🚫 <strong>Never（绝对禁止）</strong>：直连生产库、提交密钥、删线上数据。AI 碰到就必须停，报错。

![绿色允许自动执行，黄色要求先确认，红色表示禁止操作。](</assets/articles/ClaudeCode/Spec001/assets/三色标签.webp> "三色标签")

注意：刚开始时，Ask First多放一点，跑1-2周后哪些操作AI每次都对，再放到Always中；规则必须写具体，重要变更需确认就不够具体，改为“修改已有API的URL路径需确认”；

Never规则不能只靠AI自觉，需要增加多层防线。

（1）Spec声明：影响AI生成倾向，但拦截不住

（2）配置模版：`.env.example`里不放真实密钥

（3）Pre-commit hook：正则扫密钥硬编码、生产环境连接串，提交时自动拦截

（4）AI IDE配置：`.cursorignore`阻止Cursor读取`.env.production`之类的文件

## 大型项目 Sepc {#large-projects}

（1）10个模块以内:分文件存储

```latex
specs/
├── global/              # 全局约束
│   ├── conventions.md   # 代码规范
│   └── architecture.md  # 架构概览
├── backend/             # 后端规格
│   ├── api/
│   ├── service/
│   └── persistence/
├── frontend/            # 前端规格
└── shared/              # 共享契约
    └── dto.md
```

（2）10-30个模块：摘要索引
可先让AI生成一份目录+关键词索引：

```markdown
## Spec 索引

- [数据库设计](specs/db/schema.md) - 关键词: PostgreSQL, 索引优化
- [用户 API](specs/backend/api/user.md) - 关键词: REST, JWT, 鉴权
- [订单服务](specs/backend/service/order.md) - 关键词: 事务, 幂等
```

（3）30模块以上：RAG向量检索

手动选文件不现实了，得上 RAG。

（4）不分规模打法：单会话单任务

```markdown
Session 1: 数据库设计
├── 输入: global/conventions.md + backend/db/
├── 输出: 完成实体设计
└── 关闭会话

Session 2: API 实现
├── 输入: Session 1 产出 + backend/api/
├── 输出: 完成 Controller
└── 关闭会话
```

## 完成自检清单 {#checklist}

任务完成后，要让AI按照清单自己过一遍。比如完成Task-001后，需要逐项确认：

- 所有 API 错误返回都符合统一格式
- 数据库查询命中了指定联合索引
- 优惠券和秒杀的互斥逻辑已正确实现
- 单元测试覆盖了空值、越界、并发等边界场景
- 分支覆盖率（branch coverage）>= 80%
- 圈复杂度 <= 10

如果有哪一项没法确认，不能糊弄过去，要把原因写出来。

**Gherkin 风格，适合 BDD**

```markdown
Feature: 用户登录
  作为注册用户
  我希望通过邮箱和密码登录系统
  以便访问受保护的个人资源

  Background:
    Given 系统已存在以下用户:
      | 邮箱              | 密码         | 状态   |
      | 示例邮箱  | 示例口令  | 激活   |
      | 示例邮箱   | 示例口令  | 锁定   |
      | 示例邮箱  | 示例口令 | 未激活 |

  @smoke @happy-path
  Scenario: 使用有效凭据登录成功
    Given 用户准备登录邮箱 "示例邮箱"
    When 用户提交登录请求，密码为 "示例口令"
    Then 返回状态码 200
    And 响应体包含有效的 JWT token
    And token 有效期为 24 小时
    And 响应头包含 "Set-Cookie"

  @negative
  Scenario: 使用错误密码登录失败
    Given 用户准备登录邮箱 "示例邮箱"
    When 用户提交登录请求，密码为 "WrongPassword"
    Then 返回状态码 401
    And 错误信息为 "Invalid credentials"
    And 响应不暴露是邮箱错误还是密码错误

  @negative
  Scenario: 使用未注册邮箱登录失败
    Given 系统中不存在邮箱 "示例邮箱"
    When 用户用该邮箱和任意密码提交登录
    Then 返回状态码 401
    And 错误信息为 "Invalid credentials"

  @negative
  Scenario: 登录请求缺少密码字段
    Given 用户提供邮箱 "示例邮箱" 但不提供密码
    When 用户提交登录请求
    Then 返回状态码 422
    And 错误信息明确指出密码为必填项

  @negative
  Scenario: 登录请求缺少邮箱字段
    Given 用户提供密码 "示例口令" 但不提供邮箱
    When 用户提交登录请求
    Then 返回状态码 422
    And 错误信息明确指出邮箱为必填项

  @negative
  Scenario: 使用无效邮箱格式登录
    Given 用户提供邮箱 "not-an-email" 和密码 "示例口令"
    When 用户提交登录请求
    Then 返回状态码 422
    And 错误信息提示邮箱格式无效

  @negative
  Scenario: 密码为空时登录失败
    Given 用户提供邮箱 "示例邮箱" 且密码为空字符串
    When 用户提交登录请求
    Then 返回状态码 422
    And 错误信息提示密码不能为空

  @negative @edge-case
  Scenario: 多次失败后账户被锁定
    Given 用户 "示例邮箱" 已连续失败登录 4 次
    When 用户再次使用错误密码提交登录
    Then 返回状态码 423
    And 错误信息为 "Account locked"
    And 账户状态被设置为锁定

  @negative
  Scenario: 锁定账户无法登录
    Given 用户 "示例邮箱" 处于锁定状态
    When 用户用正确密码 "示例口令" 提交登录
    Then 返回状态码 423
    And 错误信息为 "Account locked"

  @negative
  Scenario: 未激活账户无法登录
    Given 用户 "示例邮箱" 尚未激活
    When 用户用正确密码 "示例口令" 提交登录
    Then 返回状态码 403
    And 错误信息为 "Account not activated"

  @performance
  Scenario: 登录接口响应时间在可接受范围内
    Given 系统处于正常负载
    When 用户使用有效凭据发起登录请求
    Then 接口响应时间不超过 500 毫秒

  @security
  Scenario: 登录接口防止暴力破解
    Given 同一 IP 在 1 分钟内请求登录超过 10 次
    When 该 IP 再次发起登录请求
    Then 返回状态码 429
    And 错误信息提示请求过于频繁
```

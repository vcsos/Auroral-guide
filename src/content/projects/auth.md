---
title: "UniAuth"
type: "通用权限中台"
stack: "Spring Security  /  MySQL  /  Redis"
question: "角色权限变了，Redis 里的旧记录怎么办？"
posts:
  - "mysql-core"
  - "java-collection-questions-01"
  - "java-concurrency"
intro: "将用户、角色与可访问的资源关联起来，统一管理账户、菜单、按钮权限和操作日志。"
steps:
  - "用户账户"
  - "角色分配"
  - "资源授权"
detail: "Spring Security 认证，RBAC 角色授权，MySQL 与 Redis 的 Cache-Aside 和延迟双删，AOP 异步记录操作日志。"
footStack: "Spring Security · MyBatis-Plus · MySQL · Redis · Vue 3"
order: 2
demo: "auth"
---

UniAuth 聚焦 RBAC 角色授权、撤权时的缓存一致性（延迟双删）与 AOP 异步操作日志落库。

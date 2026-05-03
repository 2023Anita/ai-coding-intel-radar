# Codex + Cloudflare Skill Workflow

## 中文

在 Codex 中，`cloudflare:cloudflare` 适合处理 Cloudflare 平台选型、配置和实现问题。

你可以这样调用：

```text
[$cloudflare:cloudflare] 我想做一个 Cloudflare Worker 情报雷达。
请使用 Workers Cron 定时抓取，D1 去重，R2 保存原始快照，并提供 /daily?date=YYYY-MM-DD API。
请优先参考 Cloudflare 官方文档，避免使用过时 API。
```

### 适合交给 Cloudflare skill 的任务

- Workers Cron 设计。
- Wrangler 配置检查。
- D1 schema 设计。
- R2 bucket binding。
- Worker API 路由。
- Cloudflare 部署排障。

### 不适合直接交给 Cloudflare 的任务

- 直接写本机 Obsidian 文件。
- 读取你的私有 vault。
- 直接访问本机 `/Users/...` 路径。

本项目采用“Cloudflare 云端采集 + Codex 本地同步”的边界，是为了避免把本地知识库暴露给云端。

## English

Use the `cloudflare:cloudflare` skill when you want Codex to reason about Cloudflare products and implementation details.

Good tasks for the skill:

- Worker Cron design.
- Wrangler configuration.
- D1 schema and bindings.
- R2 storage.
- Worker API routes.
- Deployment troubleshooting.

Keep local Obsidian writing on the local Codex side. The Cloudflare Worker should expose data, not write to your local filesystem.

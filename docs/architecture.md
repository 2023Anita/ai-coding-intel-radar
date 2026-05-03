# Architecture / 架构

## 中文

AI Coding Intel Radar 的核心是把“云端采集”和“本地知识库写入”拆开。

```text
GitHub / OpenAI / Anthropic / Gemini
  -> Cloudflare Worker Cron
  -> collectors
  -> D1: normalized items
  -> R2: raw snapshots
  -> /daily?date=YYYY-MM-DD
  -> local Codex sync
  -> Obsidian raw/inbox
```

### 为什么这样拆

- Cloudflare 适合定时抓取、去重、存储和暴露 API。
- Codex 适合在本机生成适合个人 vault 的 Markdown。
- Obsidian vault 留在本地，不需要暴露给云端 Worker。
- D1 保存结构化结果，R2 保存原始快照，后续可追溯。

### Worker API

- `GET /health`：健康检查。
- `POST /collect`：手动触发采集。
- `GET /daily?date=YYYY-MM-DD`：返回某天的标准化情报 JSON。

### 数据字段

```ts
{
  id: string
  source: "github" | "openai" | "anthropic" | "google"
  category: "repo" | "release" | "blog" | "changelog"
  title: string
  url: string
  published_at?: string
  discovered_at: string
  summary_raw?: string
  metrics?: {
    stars?: number
    forks?: number
    language?: string
  }
  tags: string[]
  raw_ref?: string
}
```

## English

The system separates cloud collection from local knowledge-base writing.

- Cloudflare handles scheduled collection, deduplication, storage, and API exposure.
- Codex handles local Markdown rendering for your personal Obsidian vault.
- Obsidian remains local; the Worker never touches your filesystem.

This keeps the system practical, secure, and easy to fork.

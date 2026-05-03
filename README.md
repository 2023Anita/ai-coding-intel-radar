# AI Coding Intel Radar

[![Tests](https://github.com/2023Anita/ai-coding-intel-radar/actions/workflows/test.yml/badge.svg)](https://github.com/2023Anita/ai-coding-intel-radar/actions/workflows/test.yml)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020)](https://developers.cloudflare.com/workers/)
[![Codex Automation](https://img.shields.io/badge/Codex-Automation-111827)](https://openai.com/codex/)
[![Obsidian](https://img.shields.io/badge/Obsidian-Second_Brain-7C3AED)](https://obsidian.md/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**中文** | [English](#english)

每天自动追踪 GitHub Trending、Codex、Claude Code、Gemini 等 AI Coding 情报，并把结果沉淀成 Obsidian 中文卡片笔记。

![AI Coding Intel Radar architecture](assets/hero-architecture.png)

## 作者与技术栈

这个项目来自一个真实的个人自动化工作流：由 Anita 设计和维护，用 Codex 协作实现，以 Cloudflare 作为云端采集层，并把结果沉淀到 Obsidian 第二大脑。

<table>
  <tr>
    <td align="center" width="25%">
      <a href="https://github.com/2023Anita">
        <img src="https://github.com/2023Anita.png?size=120" width="72" height="72" alt="Anita GitHub avatar" />
      </a>
      <br />
      <strong>Anita</strong>
      <br />
      <sub>Creator & Maintainer</sub>
    </td>
    <td align="center" width="25%">
      <img src="https://cdn.simpleicons.org/openai/111827" width="72" height="72" alt="Codex / OpenAI logo" />
      <br />
      <strong>Codex</strong>
      <br />
      <sub>Local automation & Markdown rendering</sub>
    </td>
    <td align="center" width="25%">
      <img src="https://cdn.simpleicons.org/cloudflare/F38020" width="72" height="72" alt="Cloudflare logo" />
      <br />
      <strong>Cloudflare</strong>
      <br />
      <sub>Workers, Cron, D1, R2</sub>
    </td>
    <td align="center" width="25%">
      <img src="https://cdn.simpleicons.org/obsidian/7C3AED" width="72" height="72" alt="Obsidian logo" />
      <br />
      <strong>Obsidian</strong>
      <br />
      <sub>Second brain inbox</sub>
    </td>
  </tr>
</table>

## 为什么做这个

AI Coding 的信息更新太快：GitHub 新项目、官方 changelog、Claude Code 能力变化、Codex 生态、Gemini CLI 工具链，分散在不同地方。这个模板把它们变成一个低消耗情报雷达：

- Cloudflare Worker 定时抓取信息源。
- D1 去重并保存结构化情报。
- R2 保存原始快照，便于追溯。
- Codex 本地同步，生成中文速读卡片。
- Obsidian `raw/inbox` 接收每日情报，后续再进入你的第二大脑。

默认模式不会让 Codex 深读每个 README，也不会逐条做模型分析。它先帮你发现值得看的 3-5 条，再由你选择是否深挖。

## 架构

![Cloudflare pipeline](assets/cloudflare-pipeline.png)

```text
Sources
  -> Cloudflare Worker Cron
  -> GitHub / official source collectors
  -> D1 normalized items
  -> R2 raw snapshots
  -> /daily?date=YYYY-MM-DD
  -> Codex local sync
  -> Obsidian raw/inbox
```

生成的 Obsidian 笔记会以中文卡片呈现：

![Obsidian note flow](assets/obsidian-note-flow.png)

```markdown
## 今日最值得关注

### openai/codex

| 字段 | 内容 |
| --- | --- |
| 来源 | GitHub 仓库 |
| 指标 | 79681 stars / Rust |
| 标签 | `github` `ai-coding` `popular` `rust` |

**中文速读：** 这是一个 Rust 项目，主要围绕 Codex 工作流、技能或本地开发辅助。

**为什么值得看：** 它已经有较高关注度，适合判断 AI Coding 生态里的主流工具和基础设施。

**原文链接：** [原文](https://github.com/openai/codex)
```

## 快速开始

```bash
npm install
npm test
npm run sync:local -- --date 2026-05-03 --dry-run
```

本地真实采集并写入 Obsidian：

```bash
npm run sync:local
```

默认写入路径是：

```text
/Users/anita/obsidian2026/raw/inbox/YYYY-MM-DD-AI-Coding-每日情报.md
```

如果你的 Obsidian vault 在别处：

```bash
OBSIDIAN_INBOX="/path/to/your/vault/raw/inbox" npm run sync:local
```

## Cloudflare 配置

1. 创建 D1 数据库。
2. 创建 R2 bucket：`ai-coding-intel-raw`。
3. 替换 `wrangler.toml` 里的 `REPLACE_WITH_D1_DATABASE_ID`。
4. 应用迁移并部署：

```bash
wrangler d1 migrations apply ai-coding-intel
wrangler deploy
```

Cron 默认是 `30 0 * * *`，也就是北京时间 08:30。

部署后把 Worker URL 写进本地环境：

```bash
cp .env.example .env.local
```

编辑 `.env.local`：

```env
INTEL_WORKER_URL=https://ai-coding-intel.<your-subdomain>.workers.dev
OBSIDIAN_INBOX=/path/to/your/vault/raw/inbox
```

之后每天同步：

```bash
npm run sync:daily
```

## 如何调用 Codex 里的 Cloudflare skill

在 Codex 里可以直接描述你的目标，并显式引用 Cloudflare skill：

```text
[$cloudflare:cloudflare] 请帮我设计一个 Cloudflare Worker 自动化：
每天抓取 GitHub Trending、OpenAI changelog、Anthropic Claude Code changelog、Gemini API release notes。
要求使用 Workers Cron、D1 去重、R2 保存原始快照，并提供 /daily?date=YYYY-MM-DD 给本机同步脚本读取。
```

更完整的 prompt 见 [docs/prompts.md](docs/prompts.md)。

## 如何写入 Obsidian

这个项目不会直接改你的整个 vault，只写入 `raw/inbox`。这和“第二大脑编译工厂”的思路一致：

```text
外部信息 -> raw/inbox -> 人工/AI 增量整理 -> summaries / concepts / indexes
```

推荐 frontmatter：

```yaml
---
source_url:
author: Cloudflare + Codex automation
published: 2026-05-03
type: newsletter
topics: [AI, Dev]
tags: [ai-coding, github-trending, codex, claude-code, gemini]
---
```

完整说明见 [docs/obsidian-workflow.md](docs/obsidian-workflow.md)。

## 低消耗模式

这个模板默认是“雷达”，不是“研究员”：

- 不打开每个 GitHub README。
- 不逐条调用模型深度总结。
- 只保留标题、指标、标签、链接和中文速读。
- 每天生成“待你点选深挖”清单。
- 你挑 3-5 条，再让 Codex 做深度阅读。

这样可以避免每天消耗大量 Codex 额度，同时仍然掌握信息差。

## 文档

- [架构与数据流](docs/architecture.md)
- [如何调用 Codex Cloudflare skill](docs/codex-cloudflare-skill.md)
- [Obsidian 工作流](docs/obsidian-workflow.md)
- [可复制 prompts](docs/prompts.md)
- [每日笔记示例](examples/daily-note.md)

## 安全说明

- 不要提交 `.env.local`。
- 不要提交 Cloudflare token、GitHub token、OpenAI key。
- `wrangler.toml` 使用占位符 `REPLACE_WITH_D1_DATABASE_ID`。
- 默认不会自动部署 Cloudflare。

## License

MIT

---

<a id="english"></a>

# AI Coding Intel Radar

[中文](#ai-coding-intel-radar) | **English**

A Cloudflare + Codex + Obsidian template for building a daily AI Coding intelligence radar.

It watches fast-moving AI Coding signals from GitHub, Codex, Claude Code, Gemini, and official changelogs, then writes a Chinese reading-card note into your Obsidian `raw/inbox`.

## Creator & Stack

This project comes from a real personal automation workflow: designed and maintained by Anita, implemented with Codex, powered by Cloudflare, and archived into an Obsidian second brain.

<table>
  <tr>
    <td align="center" width="25%">
      <a href="https://github.com/2023Anita">
        <img src="https://github.com/2023Anita.png?size=120" width="72" height="72" alt="Anita GitHub avatar" />
      </a>
      <br />
      <strong>Anita</strong>
      <br />
      <sub>Creator & Maintainer</sub>
    </td>
    <td align="center" width="25%">
      <img src="https://cdn.simpleicons.org/openai/111827" width="72" height="72" alt="Codex / OpenAI logo" />
      <br />
      <strong>Codex</strong>
      <br />
      <sub>Local automation & Markdown rendering</sub>
    </td>
    <td align="center" width="25%">
      <img src="https://cdn.simpleicons.org/cloudflare/F38020" width="72" height="72" alt="Cloudflare logo" />
      <br />
      <strong>Cloudflare</strong>
      <br />
      <sub>Workers, Cron, D1, R2</sub>
    </td>
    <td align="center" width="25%">
      <img src="https://cdn.simpleicons.org/obsidian/7C3AED" width="72" height="72" alt="Obsidian logo" />
      <br />
      <strong>Obsidian</strong>
      <br />
      <sub>Second brain inbox</sub>
    </td>
  </tr>
</table>

## Why

AI Coding moves too quickly to track manually. This template turns scattered updates into a practical low-cost radar:

- Cloudflare Worker runs on a daily Cron Trigger.
- D1 stores normalized and deduplicated items.
- R2 keeps raw snapshots for traceability.
- Codex runs a local sync and renders Chinese reading cards.
- Obsidian receives the daily note in `raw/inbox`.

## Quick Start

```bash
npm install
npm test
npm run sync:local -- --date 2026-05-03 --dry-run
```

Run a real local collection:

```bash
npm run sync:local
```

Use a custom Obsidian inbox:

```bash
OBSIDIAN_INBOX="/path/to/your/vault/raw/inbox" npm run sync:local
```

## Cloudflare Setup

Create D1 and R2 resources, replace the placeholder D1 id in `wrangler.toml`, then run:

```bash
wrangler d1 migrations apply ai-coding-intel
wrangler deploy
```

Set your local Worker URL:

```bash
cp .env.example .env.local
```

```env
INTEL_WORKER_URL=https://ai-coding-intel.<your-subdomain>.workers.dev
OBSIDIAN_INBOX=/path/to/your/vault/raw/inbox
```

Daily sync:

```bash
npm run sync:daily
```

## Cost-Aware by Default

This project is a radar, not an always-on research agent. It does not read every README or run deep model analysis for every item. It surfaces candidates first; you pick the few worth deeper Codex research.

## Documentation

- [Architecture](docs/architecture.md)
- [Codex Cloudflare skill workflow](docs/codex-cloudflare-skill.md)
- [Obsidian workflow](docs/obsidian-workflow.md)
- [Prompts](docs/prompts.md)
- [Daily note example](examples/daily-note.md)

## License

MIT

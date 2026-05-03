# Obsidian Workflow / Obsidian 工作流

## 中文

推荐把每日情报先写入：

```text
raw/inbox/YYYY-MM-DD-AI-Coding-每日情报.md
```

`raw/inbox` 是入口，不是最终知识库。后续可以再由你或 AI 增量整理到：

- `wiki/summaries`
- `wiki/concepts`
- `intelligence/ai-news`
- `resources/prompts`
- `learning/deep-dives`

### 推荐 frontmatter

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

### 每日笔记结构

```markdown
# YYYY-MM-DD AI Coding 每日情报

## 阅读导航
## 今日最值得关注
## GitHub 新增趋势项目
## GitHub 最受欢迎项目
## 官方更新：OpenAI / Codex
## 官方更新：Anthropic / Claude
## 官方更新：Google / Gemini
## 值得进入第二大脑的条目
## 待你点选深挖
```

## English

Write generated notes into `raw/inbox` first. Treat it as an intake lane, not the final knowledge layer.

The generated cards are intentionally lightweight. They help you decide what to read deeply without spending model budget on every item.

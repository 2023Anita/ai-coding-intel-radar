# Prompts / 可复制 Prompt

## 设计 Cloudflare 采集层

```text
[$cloudflare:cloudflare] 请帮我设计一个 Cloudflare Worker 自动化：
每天抓取 GitHub Trending、OpenAI changelog、Anthropic Claude Code changelog、Gemini API release notes。
要求使用 Workers Cron、D1 去重、R2 保存原始快照，并提供 /daily?date=YYYY-MM-DD 给本机同步脚本读取。
第一版要低消耗，不要逐条深读 README。
```

## 生成 Obsidian 每日情报卡片

```text
请把今天的 AI Coding 情报 JSON 转成 Obsidian Markdown。
要求：
- 中文输出。
- 写入 raw/inbox。
- 使用 frontmatter。
- 每条信息保留原文链接。
- 只做低消耗雷达，不深读 README。
- 最后生成“待我点选深挖”的 3-5 条清单。
```

## 深挖少量条目

```text
请只深读下面 3 个 GitHub 项目：
1. <url>
2. <url>
3. <url>

请输出：
- 这个项目解决什么问题
- 为什么最近值得关注
- 对 AI Coding 工作流有什么启发
- 是否值得收藏到 Obsidian 第二大脑
```

## Publish This Template

```text
[@github] 请把这个 Cloudflare + Codex + Obsidian 情报雷达整理成高质量 GitHub 开源模板。
要求 README 中英双语，有架构图、快速开始、Cloudflare skill 调用方式、Obsidian 工作流、示例输出、MIT License。
```

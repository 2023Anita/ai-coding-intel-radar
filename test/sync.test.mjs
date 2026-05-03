import test from "node:test";
import assert from "node:assert/strict";
import sample from "../fixtures/sample-daily.json" with { type: "json" };
import { renderDailyMarkdown } from "../scripts/sync-to-obsidian.mjs";

test("renderDailyMarkdown creates Obsidian-compatible daily intelligence note", () => {
  const markdown = renderDailyMarkdown(sample, "2026-05-03");

  assert.match(markdown, /^---\nsource_url:\nauthor: Cloudflare \+ Codex automation/m);
  assert.match(markdown, /# 2026-05-03 AI Coding 每日情报/);
  assert.match(markdown, /## 今日最值得关注/);
  assert.match(markdown, /## GitHub 新增趋势项目/);
  assert.match(markdown, /## 官方更新：Anthropic \/ Claude/);
  assert.match(markdown, /example\/agent-workbench/);
  assert.match(markdown, /\[原文\]\(https:\/\/github.com\/example\/agent-workbench\)/);
});

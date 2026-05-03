#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { collectIntel, ensureItemIds, buildDailyPayload } from "../src/collector.mjs";

const DEFAULT_OBSIDIAN_INBOX = "/Users/anita/obsidian2026/raw/inbox";
const DAILY_LIMITS = {
  top: 5,
  githubNew: 10,
  githubPopular: 6,
  secondBrain: 3,
  followUp: 5
};

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

async function main() {
  await loadDotEnvLocal();
  const args = parseArgs(process.argv.slice(2));
  const date = args.date || new Date().toISOString().slice(0, 10);
  const inbox = args.inbox || process.env.OBSIDIAN_INBOX || DEFAULT_OBSIDIAN_INBOX;
  const payload = await loadDailyPayload(args, date);
  const markdown = renderDailyMarkdown(payload, date);
  const outputPath = path.join(inbox, `${date}-AI-Coding-每日情报.md`);

  if (args.dryRun) {
    console.log(markdown);
    return;
  }

  await writeFile(outputPath, markdown, "utf8");
  console.log(`Wrote ${outputPath}`);
  console.log(`Items: ${Array.isArray(payload.items) ? payload.items.length : 0}`);
  console.log("Mode: low-cost radar; no README deep reading or model analysis was performed.");
}

async function loadDotEnvLocal() {
  try {
    const content = await readFile(".env.local", "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const [key, ...rest] = trimmed.split("=");
      if (!process.env[key]) {
        process.env[key] = rest.join("=").replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    // Optional local config; direct env vars and CLI args still work.
  }
}

async function loadDailyPayload(args, date) {
  if (args.localCollect) {
    const now = new Date(`${date}T00:30:00.000Z`);
    const items = await ensureItemIds(await collectIntel({ now }));
    return buildDailyPayload(items, date);
  }

  if (args.input) {
    return JSON.parse(await readFile(args.input, "utf8"));
  }

  const baseUrl = args.url || process.env.INTEL_WORKER_URL;
  if (!baseUrl) {
    throw new Error("Missing Worker URL. Set INTEL_WORKER_URL or pass --url https://...workers.dev");
  }

  const endpoint = new URL("/daily", baseUrl);
  endpoint.searchParams.set("date", date);
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`Failed to fetch daily payload: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

export function renderDailyMarkdown(payload, date = payload.date) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  const githubRepos = items.filter((item) => item.source === "github" && item.category === "repo");
  const githubNew = githubRepos.filter((item) => hasTag(item, "fresh") || hasTag(item, "new-fast"));
  const githubPopular = githubRepos.filter((item) => hasTag(item, "popular") || (item.metrics?.stars || 0) >= 1000);
  const openai = items.filter((item) => item.source === "openai");
  const anthropic = items.filter((item) => item.source === "anthropic");
  const google = items.filter((item) => item.source === "google");
  const top = rankItems(items).slice(0, DAILY_LIMITS.top);
  const githubNewTop = rankItems(githubNew).slice(0, DAILY_LIMITS.githubNew);
  const githubPopularTop = rankItems(githubPopular).slice(0, DAILY_LIMITS.githubPopular);
  const followUp = rankItems(items.filter(needsFollowUp)).slice(0, DAILY_LIMITS.followUp);

  return [
    "---",
    "source_url:",
    "author: Cloudflare + Codex automation",
    `published: ${date}`,
    "type: newsletter",
    "topics: [AI, Dev]",
    "tags: [ai-coding, github-trending, codex, claude-code, gemini]",
    "---",
    "",
    `# ${date} AI Coding 每日情报`,
    "",
    `> 低消耗雷达模式：自动采集 ${items.length} 条 AI Coding 情报，只保留标题、描述、指标和链接；不自动深读 README，不做逐条模型分析。新资料先进入 raw/inbox，后续再按 vault 规则增量整理。`,
    "",
    "## 阅读导航",
    "",
    `| 模块 | 数量 | 用法 |`,
    `| --- | ---: | --- |`,
    `| 今日最值得关注 | ${top.length} | 先看这里，判断今天有没有值得深挖的新方向 |`,
    `| 新增趋势项目 | ${githubNewTop.length} | 看新增速度和新工具苗头 |`,
    `| 最受欢迎项目 | ${githubPopularTop.length} | 看长期热门基础设施和生态变化 |`,
    `| 官方更新 | ${openai.length + anthropic.length + google.length} | 跟踪 OpenAI、Anthropic、Google 的正式发布 |`,
    "",
    "## 今日最值得关注",
    renderCards(top, describeItem),
    "",
    "## GitHub 新增趋势项目",
    renderCards(githubNewTop, describeRepo),
    "",
    "## GitHub 最受欢迎项目",
    renderCards(githubPopularTop, describeRepo),
    "",
    "## 官方更新：OpenAI / Codex",
    renderCards(openai, describeOfficial),
    "",
    "## 官方更新：Anthropic / Claude",
    renderCards(anthropic, describeOfficial),
    "",
    "## 官方更新：Google / Gemini",
    renderCards(google, describeOfficial),
    "",
    "## 值得进入第二大脑的条目",
    renderList(top.slice(0, DAILY_LIMITS.secondBrain), (item) => `- [ ] ${item.title} - ${reasonForSecondBrain(item)} ${link(item)}`),
    "",
    "## 待你点选深挖",
    "看到真正有价值的条目后，再让我深读 3-5 条即可，避免每天消耗大量 Codex 额度。",
    "",
    renderList(followUp, (item) => `- [ ] ${item.title} - ${followUpReason(item)} ${link(item)}`),
    ""
  ].join("\n");
}

function parseArgs(argv) {
  const args = {};
  const booleanFlags = new Set(["dry-run", "local-collect"]);
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (current.startsWith("--")) {
      const key = current.slice(2).replace(/-([a-z])/g, (_, char) => char.toUpperCase());
      if (booleanFlags.has(current.slice(2))) {
        args[key] = true;
        continue;
      }
      args[key] = argv[index + 1];
      index += 1;
    }
  }
  return args;
}

function rankItems(items) {
  return [...items].sort((a, b) => scoreItem(b) - scoreItem(a));
}

function scoreItem(item) {
  let score = 0;
  if (item.source === "github") score += 10;
  if (item.category === "repo") score += 10;
  if (hasTag(item, "new-fast") || hasTag(item, "fresh")) score += 12;
  if (hasTag(item, "official")) score += 8;
  score += Math.min(Math.floor((item.metrics?.stars || 0) / 500), 20);
  return score;
}

function describeItem(item) {
  if (item.category === "repo") return describeRepo(item);
  return describeOfficial(item);
}

function describeRepo(item) {
  const metrics = formatRepoMetrics(item);
  const brief = toChineseBrief(item);
  return [
    `### ${item.title}`,
    "",
    `| 字段 | 内容 |`,
    `| --- | --- |`,
    `| 来源 | GitHub 仓库 |`,
    `| 指标 | ${metrics} |`,
    `| 标签 | ${formatTags(item.tags)} |`,
    "",
    `**中文速读：** ${brief}`,
    "",
    `**为什么值得看：** ${repoWatchReason(item)}`,
    "",
    `**原文链接：** ${link(item)}`
  ].join("\n");
}

function describeOfficial(item) {
  return [
    `### ${officialDisplayName(item)}`,
    "",
    `| 字段 | 内容 |`,
    `| --- | --- |`,
    `| 来源 | ${sourceDisplayName(item.source)} |`,
    `| 类型 | ${categoryDisplayName(item.category)} |`,
    `| 标签 | ${formatTags(item.tags)} |`,
    "",
    `**中文速读：** ${toChineseBrief(item)}`,
    "",
    `**为什么值得看：** 官方信息源，适合用来跟踪模型、产品、API 和开发工具能力变化。`,
    "",
    `**原文链接：** ${link(item)}`
  ].join("\n");
}

function reasonForSecondBrain(item) {
  if (item.category === "repo") return "可能代表新工具方向或开发工作流变化。";
  if (hasTag(item, "official")) return "官方信息源，适合沉淀为模型/产品更新时间线。";
  return "与 AI Coding 信息差相关。";
}

function needsFollowUp(item) {
  return hasTag(item, "fetch-failed") || item.category === "changelog" || scoreItem(item) >= 25;
}

function followUpReason(item) {
  if (hasTag(item, "fetch-failed")) return "抓取失败，需要手动确认。";
  if (item.category === "changelog") return "变更日志可能包含可操作的新能力。";
  return "信号较强，值得进一步阅读原文。";
}

function renderList(items, renderer) {
  if (!items.length) return "- 暂无。";
  return items.map(renderer).join("\n");
}

function renderCards(items, renderer) {
  if (!items.length) return "> 暂无。";
  return items.map((item) => renderer(item)).join("\n\n---\n\n");
}

function hasTag(item, tag) {
  return Array.isArray(item.tags) && item.tags.includes(tag);
}

function link(item) {
  return `[原文](${item.url})`;
}

function cleanSentence(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > 180 ? `${text.slice(0, 180)}...` : text;
}

function toChineseBrief(item) {
  if (hasTag(item, "fetch-failed")) {
    return "本次自动抓取失败，但这个来源仍然值得保留在监控列表里，建议稍后手动打开确认是否有重要更新。";
  }

  const raw = stripDecorations(cleanSentence(item.summary_raw || ""));
  if (!raw) {
    return item.category === "repo"
      ? "这个仓库描述较少，需要打开原文判断具体能力和适用场景。"
      : "这是官方发布源，建议关注是否出现模型、API、价格、权限或开发工具更新。";
  }

  if (containsChinese(raw)) return raw;

  if (item.category === "repo") {
    const language = item.metrics?.language ? `${item.metrics.language} ` : "";
    return `这是一个 ${language}项目，主要围绕${inferDomain(item)}。${inferUseCase(item)}${inferMaturity(item)}`;
  }

  return officialBrief(item);
}

function inferDomain(item) {
  const text = `${item.title} ${(item.summary_raw || "")} ${(item.tags || []).join(" ")}`.toLowerCase();
  if (text.includes("mcp")) return " MCP 集成、工具调用或智能体连接";
  if (text.includes("claude")) return " Claude Code 工作流、技能或周边工具";
  if (text.includes("codex")) return " Codex 工作流、技能或本地开发辅助";
  if (text.includes("gemini")) return " Gemini CLI 或 Google AI 开发工具";
  if (text.includes("browser")) return "浏览器自动化和智能体操作环境";
  if (text.includes("design") || text.includes("figma")) return " AI 设计、原型生成或设计到代码";
  if (text.includes("security")) return " AI 编程安全检查和工程规范";
  if (text.includes("prompt")) return "提示词、系统提示或开发规范";
  if (text.includes("agent")) return " AI 智能体和自动化开发流程";
  return "AI 编程和开发者效率";
}

function inferUseCase(item) {
  const text = `${item.title} ${(item.summary_raw || "")}`.toLowerCase();
  if (text.includes("debug")) return "它更像是调试和排障工具，适合在搭建智能体工作流时作为辅助能力观察。";
  if (text.includes("skill")) return "它更像是可复用技能包，适合观察不同工具如何把经验沉淀成可执行工作流。";
  if (text.includes("design") || text.includes("prototype")) return "它更像是把 AI 用到设计和原型生产，适合关注从想法到界面的自动化链路。";
  if (text.includes("security")) return "它更像是安全检查或工程护栏，适合关注 AI 编程落地后的质量控制。";
  if (text.includes("terminal") || text.includes("cli")) return "它更像是终端或命令行工具，适合关注开发者日常工作流的效率提升。";
  if (text.includes("workflow") || text.includes("automation")) return "它更像是工作流自动化工具，适合关注多步骤任务如何被智能体接管。";
  if (text.includes("agent")) return "它更像是智能体框架或智能体应用，适合关注任务规划、工具调用和自动执行能力。";
  return "它适合作为趋势雷达里的候选项，先看方向是否与你的 AI 编程学习和工具链相关。";
}

function inferMaturity(item) {
  const stars = item.metrics?.stars || 0;
  if (stars >= 10000) return "关注度很高，更适合看生态位置和长期趋势。";
  if (stars >= 1000) return "已有明显关注度，值得快速扫一眼 README 判断真实质量。";
  if (hasTag(item, "new-fast") || hasTag(item, "fresh")) return "它的价值在于新鲜度，适合用来捕捉早期信息差。";
  return "当前仍需人工筛选，不建议直接当作成熟工具采用。";
}

function officialBrief(item) {
  if (item.source === "openai" && item.category === "changelog") {
    return "这是 OpenAI API 和相关开发能力的变更入口，适合跟踪模型、接口、工具调用和 Codex 相关能力是否有更新。";
  }
  if (item.source === "openai") {
    return "这是 OpenAI 官方新闻入口，适合捕捉产品发布、研究进展和安全公告。";
  }
  if (item.source === "anthropic" && item.url.includes("claude.com")) {
    return "这是 Claude Code 官方变更日志，适合跟踪 CLI、权限、插件、MCP、IDE 集成和工程体验变化。";
  }
  if (item.source === "anthropic") {
    return "这是 Anthropic 官方新闻入口，适合跟踪 Claude、企业产品、安全政策和研究方向。";
  }
  if (item.source === "google" && item.url.includes("gemini-api")) {
    return "这是 Gemini API 官方发布说明，适合跟踪模型、工具调用、多模态、音视频和开发者 API 变化。";
  }
  if (item.source === "google") {
    return "这是 Google AI 开发者信息源，适合跟踪 Gemini、开发者工具和 Google AI 生态动态。";
  }
  return "这是官方信息源，适合跟踪产品、模型和开发工具能力变化。";
}

function repoWatchReason(item) {
  if (hasTag(item, "fresh") || hasTag(item, "new-fast")) {
    return "它属于新增或快速增长信号，适合判断今天出现了哪些新工具苗头。";
  }
  if ((item.metrics?.stars || 0) >= 1000) {
    return "它已经有较高关注度，适合判断 AI Coding 生态里的主流工具和基础设施。";
  }
  return "它与 AI Coding 关键词匹配，可作为后续人工筛选的候选条目。";
}

function formatRepoMetrics(item) {
  const parts = [];
  if (item.metrics?.stars) parts.push(`${item.metrics.stars} stars`);
  if (item.metrics?.forks) parts.push(`${item.metrics.forks} forks`);
  if (item.metrics?.language) parts.push(item.metrics.language);
  return parts.length ? parts.join(" / ") : "暂无指标";
}

function formatTags(tags = []) {
  return tags.length ? tags.map((tag) => `\`${tag}\``).join(" ") : "暂无";
}

function sourceDisplayName(source) {
  return {
    github: "GitHub",
    openai: "OpenAI",
    anthropic: "Anthropic / Claude",
    google: "Google / Gemini"
  }[source] || source;
}

function categoryDisplayName(category) {
  return {
    repo: "仓库",
    release: "发布",
    blog: "博客",
    changelog: "变更日志"
  }[category] || category;
}

function officialDisplayName(item) {
  if (item.source === "openai" && item.category === "changelog") return "OpenAI API / Codex 变更日志";
  if (item.source === "openai") return "OpenAI 官方新闻";
  if (item.source === "anthropic" && item.url.includes("claude.com")) return "Claude Code 官方变更日志";
  if (item.source === "anthropic") return "Anthropic 官方新闻";
  if (item.source === "google" && item.url.includes("gemini-api")) return "Gemini API 官方发布说明";
  if (item.source === "google") return "Google AI 开发者博客";
  return item.title;
}

function containsChinese(value) {
  return /[\u4e00-\u9fff]/.test(value);
}

function stripDecorations(value) {
  return String(value || "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

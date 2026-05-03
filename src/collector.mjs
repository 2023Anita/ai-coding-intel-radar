import { DEFAULT_KEYWORDS, OFFICIAL_SOURCES } from "./config.mjs";
import { dateDaysAgo, normalizeWhitespace, sha256Hex, stripHtml, todayUTC } from "./utils.mjs";

const GITHUB_API = "https://api.github.com";

export async function collectIntel({ fetchImpl = fetch, now = new Date() } = {}) {
  const discoveredAt = now.toISOString();
  const [githubItems, trendingItems, officialItems] = await Promise.all([
    collectGitHubSearch({ fetchImpl, now, discoveredAt }),
    collectGitHubTrending({ fetchImpl, discoveredAt }),
    collectOfficialSources({ fetchImpl, discoveredAt })
  ]);

  const byUrl = new Map();
  for (const item of [...githubItems, ...trendingItems, ...officialItems]) {
    if (!item.url || byUrl.has(item.url)) continue;
    byUrl.set(item.url, item);
  }
  return [...byUrl.values()];
}

async function collectGitHubSearch({ fetchImpl, now, discoveredAt }) {
  const since1d = dateDaysAgo(1, now);
  const since7d = dateDaysAgo(7, now);
  const queryTerms = ["agent", "codex", "mcp", "llm", "gemini", "claude-code"];
  const queries = queryTerms.flatMap((term) => [
    {
      label: "new-fast",
      query: `created:>=${since7d} stars:>=20 ${term}`,
      sort: "stars",
      order: "desc",
      limit: 5
    },
    {
      label: "fresh",
      query: `created:>=${since1d} ${term}`,
      sort: "stars",
      order: "desc",
      limit: 5
    },
    {
      label: "popular",
      query: `pushed:>=${since7d} stars:>=1000 ${term}`,
      sort: "stars",
      order: "desc",
      limit: 5
    }
  ]);

  const batches = await Promise.all(
    queries.map(async (entry) => {
      const url = `${GITHUB_API}/search/repositories?q=${encodeURIComponent(entry.query)}&sort=${entry.sort}&order=${entry.order}&per_page=${entry.limit}`;
      try {
        const data = await fetchJson(fetchImpl, url, { accept: "application/vnd.github+json" });
        return (data.items || []).map((repo) => repoToIntel(repo, entry.label, discoveredAt));
      } catch {
        return [];
      }
    })
  );
  return batches.flat();
}

async function collectGitHubTrending({ fetchImpl, discoveredAt }) {
  const url = "https://github.com/trending?since=daily";
  try {
    const html = await fetchText(fetchImpl, url);
    const matches = [...html.matchAll(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
    return matches.slice(0, 10).map((match) => {
      const repoPath = normalizeWhitespace(stripHtml(match[2])).replace(/\s*\/\s*/g, "/");
      const repoUrl = `https://github.com${match[1]}`;
      return {
        source: "github",
        category: "repo",
        title: repoPath,
        url: repoUrl,
        discovered_at: discoveredAt,
        summary_raw: "GitHub Trending daily item. Treat as supplemental signal; GitHub Search API remains the primary source.",
        metrics: {},
        tags: ["github-trending", "ai-coding"],
        raw_ref: null
      };
    });
  } catch {
    return [];
  }
}

async function collectOfficialSources({ fetchImpl, discoveredAt }) {
  const items = [];
  for (const source of OFFICIAL_SOURCES) {
    try {
      const html = await fetchText(fetchImpl, source.url);
      const title = extractPageTitle(html) || source.title;
      const summary = stripHtml(html).slice(0, 1200);
      items.push({
        source: source.source,
        category: source.category,
        title,
        url: source.url,
        discovered_at: discoveredAt,
        summary_raw: summary,
        metrics: {},
        tags: source.tags,
        raw_ref: null
      });
    } catch {
      items.push({
        source: source.source,
        category: source.category,
        title: source.title,
        url: source.url,
        discovered_at: discoveredAt,
        summary_raw: "Fetch failed; keep source visible for follow-up.",
        metrics: {},
        tags: [...source.tags, "fetch-failed"],
        raw_ref: null
      });
    }
  }
  return items;
}

function repoToIntel(repo, signal, discoveredAt) {
  const tags = [
    "github",
    "ai-coding",
    signal,
    ...(repo.language ? [repo.language.toLowerCase()] : [])
  ];
  return {
    source: "github",
    category: "repo",
    title: repo.full_name,
    url: repo.html_url,
    published_at: repo.created_at,
    discovered_at: discoveredAt,
    summary_raw: repo.description || "",
    metrics: {
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      language: repo.language || ""
    },
    tags,
    raw_ref: null
  };
}

async function fetchJson(fetchImpl, url, headers = {}) {
  const response = await fetchImpl(url, {
    headers: {
      "user-agent": "ai-coding-intel-cloudflare/0.1",
      ...headers
    }
  });
  if (!response.ok) throw new Error(`Fetch failed ${response.status}: ${url}`);
  return response.json();
}

async function fetchText(fetchImpl, url) {
  const response = await fetchImpl(url, {
    headers: { "user-agent": "ai-coding-intel-cloudflare/0.1" }
  });
  if (!response.ok) throw new Error(`Fetch failed ${response.status}: ${url}`);
  return response.text();
}

function extractPageTitle(html) {
  const match = String(html || "").match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? stripHtml(match[1]) : "";
}

export async function ensureItemIds(items) {
  return Promise.all(
    items.map(async (item) => ({
      id: item.id || await sha256Hex(item.url),
      published_at: null,
      ...item
    }))
  );
}

export function buildDailyPayload(items, date = todayUTC()) {
  const dayItems = items.filter((item) => {
    const value = item.discovered_at || item.published_at || "";
    return value.slice(0, 10) === date;
  });
  return {
    date,
    generated_at: new Date().toISOString(),
    count: dayItems.length,
    items: dayItems
  };
}

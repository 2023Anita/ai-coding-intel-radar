import { buildDailyPayload, collectIntel, ensureItemIds } from "./collector.mjs";
import { getDailyItems, saveItems } from "./storage.mjs";
import { jsonResponse, todayUTC } from "./utils.mjs";

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runCollection(env, new Date(controller.scheduledTime)));
  },

  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return jsonResponse({ ok: true, service: "ai-coding-intel" });
    }

    if (url.pathname === "/collect" && request.method === "POST") {
      const result = await runCollection(env, new Date());
      return jsonResponse(result);
    }

    if (url.pathname === "/daily") {
      const date = url.searchParams.get("date") || todayUTC();
      const items = await getDailyItems(env, date);
      return jsonResponse(buildDailyPayload(items, date));
    }

    return jsonResponse(
      {
        ok: false,
        error: "Not found",
        routes: ["/health", "POST /collect", "/daily?date=YYYY-MM-DD"]
      },
      { status: 404 }
    );
  }
};

async function runCollection(env, now) {
  const collected = await collectIntel({ now });
  const items = await ensureItemIds(collected);
  const stats = await saveItems(env, items);
  return {
    ok: true,
    collected: items.length,
    ...stats,
    generated_at: new Date().toISOString()
  };
}

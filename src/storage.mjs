import { fromJson, toJson } from "./utils.mjs";

export async function saveItems(env, items) {
  let inserted = 0;
  let updated = 0;

  for (const item of items) {
    const existing = await env.DB.prepare("SELECT id FROM intel_items WHERE url = ?")
      .bind(item.url)
      .first();

    if (env.RAW_BUCKET) {
      const rawKey = `raw/${item.discovered_at.slice(0, 10)}/${item.id}.json`;
      await env.RAW_BUCKET.put(rawKey, JSON.stringify(item, null, 2), {
        httpMetadata: { contentType: "application/json; charset=utf-8" }
      });
      item.raw_ref = rawKey;
    }

    if (existing) {
      await env.DB.prepare(`
        UPDATE intel_items
        SET title = ?, summary_raw = ?, metrics_json = ?, tags_json = ?, raw_ref = ?, updated_at = CURRENT_TIMESTAMP
        WHERE url = ?
      `).bind(
        item.title,
        item.summary_raw || "",
        toJson(item.metrics, {}),
        toJson(item.tags, []),
        item.raw_ref || null,
        item.url
      ).run();
      updated += 1;
      continue;
    }

    await env.DB.prepare(`
      INSERT INTO intel_items (
        id, source, category, title, url, published_at, discovered_at,
        summary_raw, metrics_json, tags_json, raw_ref
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      item.id,
      item.source,
      item.category,
      item.title,
      item.url,
      item.published_at || null,
      item.discovered_at,
      item.summary_raw || "",
      toJson(item.metrics, {}),
      toJson(item.tags, []),
      item.raw_ref || null
    ).run();
    inserted += 1;
  }

  return { inserted, updated };
}

export async function getDailyItems(env, date) {
  const result = await env.DB.prepare(`
    SELECT *
    FROM intel_items
    WHERE substr(discovered_at, 1, 10) = ?
    ORDER BY
      CASE source
        WHEN 'github' THEN 0
        WHEN 'openai' THEN 1
        WHEN 'anthropic' THEN 2
        WHEN 'google' THEN 3
        ELSE 4
      END,
      title
  `).bind(date).all();

  return (result.results || []).map((row) => ({
    id: row.id,
    source: row.source,
    category: row.category,
    title: row.title,
    url: row.url,
    published_at: row.published_at,
    discovered_at: row.discovered_at,
    summary_raw: row.summary_raw,
    metrics: fromJson(row.metrics_json, {}),
    tags: fromJson(row.tags_json, []),
    raw_ref: row.raw_ref
  }));
}

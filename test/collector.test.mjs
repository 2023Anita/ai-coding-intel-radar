import test from "node:test";
import assert from "node:assert/strict";
import { buildDailyPayload, ensureItemIds } from "../src/collector.mjs";

test("ensureItemIds keeps stable ids from item url", async () => {
  const [first, second] = await ensureItemIds([
    {
      source: "github",
      category: "repo",
      title: "example/repo",
      url: "https://github.com/example/repo",
      discovered_at: "2026-05-03T00:30:00Z",
      tags: []
    },
    {
      source: "github",
      category: "repo",
      title: "example/repo",
      url: "https://github.com/example/repo",
      discovered_at: "2026-05-03T00:30:00Z",
      tags: []
    }
  ]);

  assert.equal(first.id, second.id);
  assert.equal(first.id.length, 64);
});

test("buildDailyPayload filters by discovered date", () => {
  const payload = buildDailyPayload([
    { title: "today", discovered_at: "2026-05-03T00:00:00Z" },
    { title: "yesterday", discovered_at: "2026-05-02T23:00:00Z" }
  ], "2026-05-03");

  assert.equal(payload.count, 1);
  assert.equal(payload.items[0].title, "today");
});

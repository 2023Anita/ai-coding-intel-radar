#!/usr/bin/env bash
set -euo pipefail

cd "/Users/anita/ai-coding-intel-cloudflare"

if [[ -f ".env.local" ]] && grep -q '^INTEL_WORKER_URL=' ".env.local"; then
  node scripts/sync-to-obsidian.mjs "$@"
else
  echo "INTEL_WORKER_URL is not configured; using low-cost local collection fallback."
  node scripts/sync-to-obsidian.mjs --local-collect "$@"
fi

#!/usr/bin/env node
// roastline statusline — invoked by Claude Code with session JSON on stdin.
// Prints one line: live cost · duration · burn rate · roast. Zero tokens, all local.
'use strict';

const fs = require('fs');
const path = require('path');
const { packs, specials, tierFor } = require('./roasts');

const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const TIER_COLORS = ['\x1b[32m', '\x1b[32m', '\x1b[33m', '\x1b[33m', '\x1b[31m', '\x1b[91m'];
const ROAST_COLOR = '\x1b[36m';

function loadPack() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
    if (packs[cfg.pack]) return cfg.pack;
  } catch {}
  return 'classic';
}

// Estimate context usage from the last assistant message in the transcript.
// Returns a 0-100 percentage, or null if it can't tell.
function contextPct(transcriptPath) {
  try {
    const fd = fs.openSync(transcriptPath, 'r');
    const size = fs.fstatSync(fd).size;
    const len = Math.min(size, 64 * 1024);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    fs.closeSync(fd);
    const lines = buf.toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      let usage;
      try {
        usage = JSON.parse(lines[i])?.message?.usage;
      } catch {
        continue;
      }
      if (!usage) continue;
      const tokens =
        (usage.input_tokens || 0) +
        (usage.cache_read_input_tokens || 0) +
        (usage.cache_creation_input_tokens || 0);
      if (!tokens) continue;
      return Math.min(100, Math.round((tokens / 200000) * 100));
    }
  } catch {}
  return null;
}

function fmtDuration(ms) {
  const min = Math.floor(ms / 60000);
  if (min < 1) return '<1m';
  if (min < 60) return `${min}m`;
  return `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}`;
}

function render(data, packName, now) {
  const cost = data?.cost?.total_cost_usd ?? 0;
  const durMs = data?.cost?.total_duration_ms ?? 0;
  const ctxPct = data?.transcript_path ? contextPct(data.transcript_path) : null;
  const ctx = {
    cost,
    durMin: durMs / 60000,
    linesAdded: data?.cost?.total_lines_added ?? 0,
    linesRemoved: data?.cost?.total_lines_removed ?? 0,
    ctxPct: ctxPct ?? 0,
    model: data?.model?.display_name || '',
  };

  const tier = tierFor(cost);
  const tiers = packs[packName] || packs.classic;
  const lines = tiers[Math.min(tier, tiers.length - 1)];

  // Rotate every 45s so the line doesn't flicker on each refresh.
  const slot = Math.floor(now / 45000);
  let roast = lines[slot % lines.length];

  // Every 4th slot, prefer a matching conditional special.
  if (slot % 4 === 1) {
    const special = specials.find((s) => s.when(ctx));
    if (special) roast = special.line(ctx);
  }

  const parts = [];
  const costColor = TIER_COLORS[tier];
  parts.push(`${costColor}💸 $${cost.toFixed(2)}${RESET}`);
  if (durMs >= 60000) parts.push(`${DIM}${fmtDuration(durMs)}${RESET}`);
  if (durMs >= 5 * 60000 && cost > 0) {
    const perHr = cost / (durMs / 3600000);
    parts.push(`${DIM}$${perHr.toFixed(1)}/hr${RESET}`);
  }
  if (ctxPct !== null) {
    const ctxColor = ctxPct >= 80 ? '\x1b[31m' : ctxPct >= 50 ? '\x1b[33m' : DIM;
    parts.push(`${ctxColor}🧠 ${ctxPct}%${RESET}`);
  }
  parts.push(`${ROAST_COLOR}${roast}${RESET}`);
  return parts.join(`${DIM} · ${RESET}`);
}

if (require.main === module) {
  let input = '';
  process.stdin.on('data', (chunk) => (input += chunk));
  process.stdin.on('end', () => {
    let data = {};
    try {
      data = JSON.parse(input);
    } catch {}
    try {
      process.stdout.write(render(data, loadPack(), Date.now()));
    } catch {
      process.stdout.write('💸 roastline');
    }
  });
}

module.exports = { render };

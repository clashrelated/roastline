#!/usr/bin/env node
// roastline CLI — installs/removes the statusline + spinner verbs in Claude Code.
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const claudeDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const rlDir = path.join(claudeDir, 'roastline');
const settingsPath = path.join(claudeDir, 'settings.json');
const savedPath = path.join(rlDir, 'saved.json');
const configPath = path.join(rlDir, 'config.json');
const runtimeSrc = path.join(__dirname, '..', 'runtime');

const { packs, verbs } = require(path.join(runtimeSrc, 'roasts.js'));
const PACK_NAMES = Object.keys(packs);

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}

function readSettings() {
  try {
    return readJson(settingsPath, {});
  } catch (e) {
    console.error(`✖ Could not parse ${settingsPath} — fix it first, nothing was changed.`);
    process.exit(1);
  }
}

function on(pack) {
  pack = pack || readJson(configPath, {}).pack || 'classic';
  if (!PACK_NAMES.includes(pack)) return badPack(pack);

  fs.mkdirSync(rlDir, { recursive: true });
  for (const f of ['statusline.js', 'roasts.js']) {
    fs.copyFileSync(path.join(runtimeSrc, f), path.join(rlDir, f));
  }
  writeJson(configPath, { pack });

  const settings = readSettings();

  // Remember what was there before us, once, so `off` restores it exactly.
  if (!fs.existsSync(savedPath)) {
    writeJson(savedPath, {
      statusLine: settings.statusLine ?? null,
      spinnerVerbs: settings.spinnerVerbs ?? null,
    });
  }
  // Belt-and-braces full backup, once.
  if (fs.existsSync(settingsPath) && !fs.existsSync(settingsPath + '.pre-roastline')) {
    fs.copyFileSync(settingsPath, settingsPath + '.pre-roastline');
  }

  settings.statusLine = {
    type: 'command',
    command: `node "${path.join(rlDir, 'statusline.js')}"`,
    padding: 0,
  };
  settings.spinnerVerbs = { mode: 'replace', verbs };
  writeJson(settingsPath, settings);

  console.log(`🔥 roastline is ON (pack: ${pack})`);
  console.log('   Start a new Claude Code session to feel the burn.');
  console.log('   Try `roastline preview` · switch flavors with `roastline pack desi`');
}

function off() {
  if (!fs.existsSync(savedPath)) {
    console.log('roastline is not installed. Nothing to do.');
    return;
  }
  const saved = readJson(savedPath, {});
  const settings = readSettings();
  if (saved.statusLine) settings.statusLine = saved.statusLine;
  else delete settings.statusLine;
  if (saved.spinnerVerbs) settings.spinnerVerbs = saved.spinnerVerbs;
  else delete settings.spinnerVerbs;
  writeJson(settingsPath, settings);
  fs.rmSync(rlDir, { recursive: true, force: true });
  console.log('🧯 roastline removed. Your spinner is boring again.');
}

function setPack(pack) {
  if (!PACK_NAMES.includes(pack)) return badPack(pack);
  if (!fs.existsSync(rlDir)) {
    console.log('roastline is not installed yet — run `roastline` first.');
    return;
  }
  writeJson(configPath, { pack });
  console.log(`🌶  Pack switched to "${pack}". Takes effect on the next statusline refresh.`);
}

function badPack(pack) {
  console.error(`✖ Unknown pack "${pack}". Available: ${PACK_NAMES.join(', ')}`);
  process.exit(1);
}

function status() {
  const installed = fs.existsSync(rlDir);
  const settings = readSettings();
  const wired = !!settings.statusLine?.command?.includes('roastline');
  const pack = readJson(configPath, {}).pack || 'classic';
  console.log(`installed: ${installed ? 'yes' : 'no'}`);
  console.log(`statusline wired: ${wired ? 'yes' : 'no'}`);
  if (installed) console.log(`pack: ${pack}`);
  console.log(`claude dir: ${claudeDir}`);
}

function preview() {
  const { render } = require(path.join(runtimeSrc, 'statusline.js'));
  const pack = readJson(configPath, {}).pack || 'classic';
  const samples = [
    { cost: 0.03, min: 2 },
    { cost: 0.18, min: 9 },
    { cost: 0.8, min: 25 },
    { cost: 2.4, min: 47 },
    { cost: 6.1, min: 95 },
    { cost: 14.2, min: 160 },
  ];
  console.log(`pack: ${pack}\n`);
  samples.forEach((s, i) => {
    const data = {
      cost: {
        total_cost_usd: s.cost,
        total_duration_ms: s.min * 60000,
        total_lines_added: 42,
        total_lines_removed: 7,
      },
    };
    // Different rotation slot per row so the preview shows variety.
    console.log(render(data, pack, i * 45000));
  });
}

const [cmd, arg] = process.argv.slice(2);
switch (cmd) {
  case undefined:
  case 'on':
    on(arg);
    break;
  case 'off':
    off();
    break;
  case 'pack':
    setPack(arg);
    break;
  case 'status':
    status();
    break;
  case 'preview':
    preview();
    break;
  default:
    console.log(`roastline — live cost + roasts in your Claude Code spinner & statusline

usage:
  npx roastline           turn it on
  roastline off           restore your old spinner/statusline
  roastline pack <name>   switch roast pack (${PACK_NAMES.join(' | ')})
  roastline preview       see sample lines without installing
  roastline status        what's wired up`);
}

#!/usr/bin/env node
/**
 * Runs an existing Expo/npm command with an explicit store profile.
 *
 * Usage:
 *   node scripts/run-with-store-env.cjs --variant=development --store=rustore -- expo start
 *
 * Expo is launched through the local JS CLI and process.execPath so Windows
 * does not need a global `expo` binary or a shell shim.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const LOCAL_EXPO_CLI = path.join(ROOT, 'node_modules', 'expo', 'bin', 'cli');
const KNOWN_VARIANTS = new Set(['development', 'qa', 'production']);
const KNOWN_STORES = new Set(['rustore', 'googleplay']);

function fail(message) {
  console.error(`run-with-store-env FAIL — ${message}`);
  process.exit(1);
}

function readFlag(name) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((item) => item.startsWith(prefix));
  return arg ? arg.slice(prefix.length).trim().toLowerCase() : '';
}

/**
 * Maps `expo …` onto the local Expo CLI. Other commands stay unchanged.
 */
function resolveSpawnTarget(command, args) {
  if (command === 'expo') {
    if (!fs.existsSync(LOCAL_EXPO_CLI)) {
      fail(`local Expo CLI missing: ${LOCAL_EXPO_CLI}`);
    }
    return {
      command: process.execPath,
      args: [LOCAL_EXPO_CLI, ...args],
    };
  }
  return { command, args };
}

const separator = process.argv.indexOf('--');
if (separator < 0 || separator === process.argv.length - 1) {
  fail('expected -- command after profile flags');
}

const variant = readFlag('variant') || process.env.APP_VARIANT || '';
const store = readFlag('store') || process.env.APP_STORE || '';

if (!KNOWN_VARIANTS.has(variant)) {
  fail(
    `APP_VARIANT must be development, qa, or production (got: ${JSON.stringify(variant)})`
  );
}
if (!KNOWN_STORES.has(store)) {
  fail(
    `APP_STORE must be rustore or googleplay (got: ${JSON.stringify(store)})`
  );
}

const command = process.argv[separator + 1];
const args = process.argv.slice(separator + 2);
const target = resolveSpawnTarget(command, args);
const result = spawnSync(target.command, target.args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    APP_VARIANT: variant,
    APP_STORE: store,
  },
  shell: false,
});

if (result.error) {
  fail(result.error.message);
}
process.exit(result.status ?? 1);

#!/usr/bin/env node
/**
 * Runs an existing Expo/npm command with an explicit store profile.
 *
 * Usage:
 *   node scripts/run-with-store-env.cjs --variant=development --store=rustore -- expo start
 *
 * Production and QA require both --variant and --store. Development Metro
 * defaults to APP_VARIANT=development APP_STORE=rustore when those flags
 * are provided by package.json scripts.
 */
const { spawnSync } = require('node:child_process');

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
const result = spawnSync(command, args, {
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

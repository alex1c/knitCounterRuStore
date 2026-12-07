#!/usr/bin/env node
/**
 * Preliminary 16 KB page-size check for native .so dependencies.
 *
 * Inspects existing local native libraries only. Does not build an AAB.
 * Play requires 64-bit PT_LOAD alignment of at least 16384 for API 35+.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const REQUIRED_ALIGN = 16384;
const PACKAGED_ROOT = path.join(
  ROOT,
  'android',
  'app',
  'build',
  'intermediates',
  'stripped_native_libs',
  'release',
  'stripReleaseDebugSymbols',
  'out',
  'lib'
);
const INVENTORY_ROOT = path.join(ROOT, 'node_modules');
const SIXTY_FOUR_BIT = ['arm64-v8a', 'x86_64'];

function fail(message) {
  console.error(`check:16kb-native FAIL — ${message}`);
  process.exit(1);
}

function findReadelf() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT ||
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
  const ndkRoot = path.join(sdk, 'ndk');
  if (!fs.existsSync(ndkRoot)) {
    fail('Android NDK not found; cannot run llvm-readelf');
  }
  const versions = fs.readdirSync(ndkRoot).sort().reverse();
  for (const version of versions) {
    const candidate = path.join(
      ndkRoot,
      version,
      'toolchains',
      'llvm',
      'prebuilt',
      'windows-x86_64',
      'bin',
      'llvm-readelf.exe'
    );
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  fail('llvm-readelf.exe not found under the Android NDK');
}

function walkSoFiles(dir, acc) {
  if (!fs.existsSync(dir)) {
    return;
  }
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.git' || entry.name === 'src' || entry.name === 'java') {
        continue;
      }
      walkSoFiles(full, acc);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith('.so')) {
      acc.push(full);
    }
  }
}

function abiOf(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  for (const abi of ['arm64-v8a', 'armeabi-v7a', 'x86_64', 'x86']) {
    if (normalized.includes(`/${abi}/`)) {
      return abi;
    }
  }
  return 'unknown';
}

function maxLoadAlign(readelf, filePath) {
  const result = spawnSync(readelf, ['-l', filePath], { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(result.stderr || `llvm-readelf failed for ${filePath}`);
  }
  const aligns = [];
  for (const line of result.stdout.split(/\r?\n/)) {
    if (!line.includes('LOAD')) {
      continue;
    }
    const match = line.trim().match(/0x[0-9a-fA-F]+$/);
    if (match) {
      aligns.push(Number.parseInt(match[0], 16));
    }
  }
  if (aligns.length === 0) {
    throw new Error(`no PT_LOAD segments in ${filePath}`);
  }
  return Math.min(...aligns);
}

function checkFiles(readelf, files, { failOnUnaligned }) {
  const failures = [];
  const warnings = [];
  let checked64 = 0;
  for (const file of [...new Set(files)]) {
    const abi = abiOf(file);
    if (!SIXTY_FOUR_BIT.includes(abi)) {
      continue;
    }
    checked64 += 1;
    try {
      const align = maxLoadAlign(readelf, file);
      const status = align >= REQUIRED_ALIGN ? 'ALIGNED' : 'UNALIGNED';
      console.log(`${status} ${align} ${abi} ${path.relative(ROOT, file)}`);
      if (align < REQUIRED_ALIGN) {
        const detail = `${path.relative(ROOT, file)} align=${align}`;
        if (failOnUnaligned) {
          failures.push(detail);
        } else {
          warnings.push(detail);
        }
      }
    } catch (error) {
      const detail = `${path.relative(ROOT, file)} ${error.message}`;
      if (failOnUnaligned) {
        failures.push(detail);
      } else {
        warnings.push(detail);
      }
    }
  }
  return { checked64, failures, warnings };
}

const readelf = findReadelf();
const packaged = [];
walkSoFiles(PACKAGED_ROOT, packaged);
if (packaged.length === 0) {
  fail('no packaged release .so files found; run a previous native build or inspect after prebuild');
}

const packagedResult = checkFiles(readelf, packaged, { failOnUnaligned: true });
if (packagedResult.checked64 === 0) {
  fail('no packaged 64-bit native libraries found to check');
}

const inventory = [];
walkSoFiles(INVENTORY_ROOT, inventory);
const inventoryResult = checkFiles(readelf, inventory, { failOnUnaligned: false });

console.log(
  `packaged_64bit=${packagedResult.checked64} packaged_failed=${packagedResult.failures.length}`
);
console.log(
  `inventory_64bit=${inventoryResult.checked64} unused_unaligned=${inventoryResult.warnings.length}`
);
if (inventoryResult.warnings.length > 0) {
  console.log(
    `unused prebuilt note: ${inventoryResult.warnings.join('; ')}`
  );
}
if (packagedResult.failures.length > 0) {
  fail(packagedResult.failures.join('; '));
}
console.log('check:16kb-native PASS');

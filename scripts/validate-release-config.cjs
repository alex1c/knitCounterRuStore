#!/usr/bin/env node
/**
 * Validates tracked store/release integration config before production builds.
 * Store-aware: pass --store=rustore|googleplay or set APP_STORE.
 *
 * Pattern adapted from shiftCalendarRuStore / bloodPressureDiaryRuStore
 * validate-release-config.cjs. Knit Counter IDs and G2.5.6c Play ads-on gates.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const EXPECTED_EMAIL = 'rustore-alex1c@yandex.ru';
const EXPECTED_APP_NAME = 'Вязальня';
const PACKAGE_ID = 'com.calculatorplatform.knitcounter';
const QA_PACKAGE_ID = 'com.calculatorplatform.knitcounter.qa';
const RUSTORE_URL = `https://www.rustore.ru/catalog/app/${PACKAGE_ID}`;
const PLAY_URL = `https://play.google.com/store/apps/details?id=${PACKAGE_ID}`;
const RUSTORE_PRIVACY =
  'https://forest-music.ru/privacy/knitcounter/ru.html';
const PLAY_PRIVACY = 'https://forest-music.ru/privacy/knitcounter/';
const VERSION_NAME = '1.1.0';
const VERSION_CODE = 2;
const FORBIDDEN_PERMISSIONS = [
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_BACKGROUND_LOCATION',
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.READ_CONTACTS',
  'android.permission.POST_NOTIFICATIONS',
];
const FORBIDDEN_DEPENDENCIES = [
  'react-native-google-mobile-ads',
  'react-native-purchases',
  'expo-location',
  '@react-native-google-signin/google-signin',
];

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

function exists(file) {
  return fs.existsSync(path.join(ROOT, file));
}

function fail(message) {
  console.error(`validate:release-config FAIL — ${message}`);
  process.exit(1);
}

function ok(message) {
  console.log(`  ✓ ${message}`);
}

function parseFlag(name) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((item) => item.startsWith(prefix));
  return arg ? arg.slice(prefix.length).trim().toLowerCase() : '';
}

function parseStoreId() {
  const fromArg = parseFlag('store');
  const raw = (fromArg || process.env.APP_STORE || '').trim().toLowerCase();
  if (raw !== 'rustore' && raw !== 'googleplay') {
    fail(
      'APP_STORE / --store must be "rustore" or "googleplay" (required for release validation)'
    );
  }
  return raw;
}

function parseStage() {
  const stage = parseFlag('stage') || 'source';
  if (stage !== 'source' && stage !== 'prebuild' && stage !== 'release') {
    fail('stage must be source, prebuild, or release');
  }
  return stage;
}

function assertActualEnvironment(storeId, stage) {
  const variant = (process.env.APP_VARIANT || '').trim().toLowerCase();
  const store = (process.env.APP_STORE || '').trim().toLowerCase();
  if (variant !== 'production' && variant !== 'qa') {
    fail(
      `actual APP_VARIANT must be production or qa for ${stage} validation (got: ${JSON.stringify(process.env.APP_VARIANT ?? '')})`
    );
  }
  if (store !== storeId) {
    fail(
      `actual APP_STORE must be ${storeId} (got: ${JSON.stringify(process.env.APP_STORE ?? '')})`
    );
  }
  ok(`actual environment APP_VARIANT=${variant} APP_STORE=${store}`);
  return variant;
}

function resolveStore(storeId) {
  if (storeId === 'rustore') {
    return {
      storeId: 'rustore',
      appUrl: RUSTORE_URL,
      privacyPolicyUrl: RUSTORE_PRIVACY,
      optionalAdsEnabled: true,
      optionalAnalyticsEnabled: true,
    };
  }
  return {
    storeId: 'googleplay',
    appUrl: PLAY_URL,
    privacyPolicyUrl: PLAY_PRIVACY,
    optionalAdsEnabled: true,
    optionalAnalyticsEnabled: true,
  };
}

function assertIncludes(source, needle, message) {
  if (!source.includes(needle)) {
    fail(message);
  }
}

function runExpoConfig(env) {
  return spawnSync(
    process.execPath,
    [path.join(ROOT, 'node_modules', 'expo', 'bin', 'cli'), 'config', '--json'],
    {
      cwd: ROOT,
      encoding: 'utf8',
      env: {
        ...process.env,
        ...env,
      },
      shell: false,
    }
  );
}

function readExpoConfig(storeId, variant) {
  const result = runExpoConfig({
    APP_STORE: storeId,
    APP_VARIANT: variant,
  });
  if (result.status !== 0) {
    fail(
      `expo config failed for ${storeId}/${variant}: ${result.stderr || result.stdout}`
    );
  }
  try {
    return JSON.parse(result.stdout);
  } catch (error) {
    fail(`expo config JSON parse failed: ${error.message}`);
  }
}

function assertExpoConfigFails(env, message) {
  const result = runExpoConfig(env);
  if (result.status === 0) {
    fail(message);
  }
}

const storeId = parseStoreId();
const stage = parseStage();
const expected = resolveStore(storeId);
console.log(`validate:release-config — store=${storeId} stage=${stage}`);
const actualVariant = assertActualEnvironment(storeId, stage);

for (const flag of ['APP_ADS_USE_DEMO', 'APP_ADS_DIAGNOSTICS']) {
  if (process.env[flag] === '1') {
    fail(`${flag}=1 is QA-only and must be omitted for store release validation`);
  }
}

if (!exists('app.config.ts')) fail('app.config.ts missing');
if (!exists('app.json')) fail('app.json missing');
if (!exists('src/config/store.ts')) fail('src/config/store.ts missing');
if (!exists('src/config/active-store.ts')) fail('src/config/active-store.ts missing');
if (!exists('plugins/withQaApplicationId.js')) {
  fail('plugins/withQaApplicationId.js missing');
}

const appJson = JSON.parse(read('app.json'));
const storeSrc = read('src/config/store.ts');
const adsSrc = read('src/monetization/config.ts');
const packageJson = JSON.parse(read('package.json'));

if (appJson.expo?.name !== EXPECTED_APP_NAME) {
  fail(`app.json display name must be ${EXPECTED_APP_NAME}`);
}
if (appJson.expo?.android?.package !== PACKAGE_ID) {
  fail(`app.json package must stay ${PACKAGE_ID}`);
}
if (appJson.expo?.version !== VERSION_NAME) {
  fail(`app.json version must stay ${VERSION_NAME}`);
}
if (appJson.expo?.android?.versionCode !== VERSION_CODE) {
  fail(`app.json versionCode must stay ${VERSION_CODE}`);
}
ok('app.json identity matches the frozen 1.1.0 package/version');

assertIncludes(storeSrc, `ANDROID_PACKAGE_ID = '${PACKAGE_ID}'`, 'store.ts package drifted');
assertIncludes(storeSrc, QA_PACKAGE_ID, 'store.ts missing QA applicationId');
assertIncludes(storeSrc, EXPECTED_EMAIL, 'store.ts missing support email');
assertIncludes(
  storeSrc,
  'rustore.ru/catalog/app/',
  'store.ts missing RuStore listing URL'
);
assertIncludes(
  storeSrc,
  'play.google.com/store/apps/details?id=',
  'store.ts missing Play listing URL'
);
assertIncludes(storeSrc, PACKAGE_ID, 'store.ts listing URLs must keep the published package');
assertIncludes(storeSrc, "optionalAdsEnabled: true", 'RuStore ads gate missing');
assertIncludes(
  storeSrc,
  'optionalAdsEnabled: true',
  'Google Play ads gate must be enabled after G2.5.6c'
);
assertIncludes(
  storeSrc,
  'optionalAnalyticsEnabled: true',
  'Google Play analytics gate must be enabled after G2.5.6c'
);
// Ensure no leftover Play-off literals remain in STORE_CONFIGS.
if (/googleplay:[\s\S]*?optionalAdsEnabled:\s*false/.test(storeSrc)) {
  fail('Google Play optionalAdsEnabled must not stay false after G2.5.6c');
}
if (/googleplay:[\s\S]*?optionalAnalyticsEnabled:\s*false/.test(storeSrc)) {
  fail('Google Play optionalAnalyticsEnabled must not stay false after G2.5.6c');
}
ok('store.ts keeps package, listing URLs, and Play ads/analytics on');

if (!adsSrc.includes('INTERSTITIAL_ENABLED = false')) {
  fail('interstitial must remain disabled in both stores');
}
if (!adsSrc.includes("R-M-19973799-1") || !adsSrc.includes("R-M-19973799-5")) {
  fail('RuStore production banner IDs missing from monetization config');
}
if (
  !adsSrc.includes("R-M-19973799-7") ||
  !adsSrc.includes("R-M-19973799-11") ||
  !adsSrc.includes("R-M-19973799-12")
) {
  fail('Google Play production banner/interstitial IDs missing from monetization config');
}
if (!adsSrc.includes('demo-banner-yandex')) {
  fail('official demo banner ID missing for QA/dev');
}
ok('monetization config keeps store-aware production IDs, demo QA IDs, and interstitial off');

for (const dep of FORBIDDEN_DEPENDENCIES) {
  if (packageJson.dependencies?.[dep] || packageJson.devDependencies?.[dep]) {
    fail(`forbidden G2.1 dependency present: ${dep}`);
  }
}
ok('no Billing, GeoIP, CMP, or location SDK was added');

const productionConfig = readExpoConfig(storeId, 'production');
if (productionConfig.android?.package !== PACKAGE_ID) {
  fail(`production ${storeId} package must stay ${PACKAGE_ID}`);
}
if (productionConfig.extra?.storeId !== storeId) {
  fail(`production extra.storeId must be ${storeId}`);
}
if (productionConfig.extra?.appVariant !== 'production') {
  fail('production extra.appVariant must be production');
}
if (productionConfig.extra?.qaApplicationId) {
  fail('production config must not embed a QA applicationId');
}
if (productionConfig.extra?.adsUseDemo === true) {
  fail('production config must not enable demo ads');
}
if (Boolean(productionConfig.extra?.optionalAdsEnabled) !== expected.optionalAdsEnabled) {
  fail(`${storeId} production optionalAdsEnabled mismatch`);
}
if (
  Boolean(productionConfig.extra?.optionalAnalyticsEnabled) !==
  expected.optionalAnalyticsEnabled
) {
  fail(`${storeId} production optionalAnalyticsEnabled mismatch`);
}
ok(`production Expo config resolved for ${storeId}`);

const qaConfig = readExpoConfig(storeId, 'qa');
if (qaConfig.android?.package !== PACKAGE_ID) {
  fail('QA must keep the production namespace package');
}
if (qaConfig.extra?.qaApplicationId !== QA_PACKAGE_ID) {
  fail(`QA extra.qaApplicationId must be ${QA_PACKAGE_ID}`);
}
if (qaConfig.extra?.adsUseDemo !== true) {
  fail('QA config must enable demo ads');
}
if (qaConfig.extra?.storeId !== storeId) {
  fail(`QA extra.storeId must be ${storeId}`);
}
if (qaConfig.extra?.optionalAnalyticsEnabled !== false) {
  fail('QA Expo config must disable native analytics for both stores');
}
ok(`QA Expo config resolved for ${storeId} with isolated applicationId`);

const developmentConfig = readExpoConfig('rustore', 'development');
if (developmentConfig.extra?.appVariant !== 'development') {
  fail('explicit development profile must resolve appVariant=development');
}
ok('explicit development Expo config resolved for Metro');

assertExpoConfigFails(
  { APP_VARIANT: 'prodution', APP_STORE: storeId },
  'unknown APP_VARIANT typo must fail closed'
);
assertExpoConfigFails(
  { APP_VARIANT: 'production', APP_STORE: '' },
  'production expo config must fail closed when APP_STORE is missing'
);
assertExpoConfigFails(
  { NODE_ENV: 'production', APP_VARIANT: '', APP_STORE: '' },
  'NODE_ENV=production without APP_VARIANT/APP_STORE must fail closed'
);
ok('invalid variant/store combinations fail closed on real Expo config');

function expectedNativeApplicationId(variant) {
  return variant === 'qa' ? QA_PACKAGE_ID : PACKAGE_ID;
}

function readNativeApplicationId(gradle) {
  const match = gradle.match(/applicationId\s+['"]([^'"]+)['"]/);
  if (!match) {
    fail('generated android/app/build.gradle is missing applicationId');
  }
  return match[1];
}

const gradleOverride = parseFlag('gradle');
const gradlePath = gradleOverride
  ? path.resolve(ROOT, gradleOverride)
  : path.join(ROOT, 'android', 'app', 'build.gradle');
if (stage === 'prebuild' || stage === 'release') {
  if (!fs.existsSync(gradlePath)) {
    fail(`stage ${stage} requires android/app/build.gradle`);
  }
}
// Source stage validates Expo/store source only. A local gitignored android/
// tree may be a stale QA prebuild and must not fail store-config checks.
if (stage === 'source' && !gradleOverride) {
  ok('source stage does not claim generated native artifacts');
} else if (fs.existsSync(gradlePath)) {
  const gradle = fs.readFileSync(gradlePath, 'utf8');
  const nativeApplicationId = readNativeApplicationId(gradle);
  const expectedApplicationId = expectedNativeApplicationId(actualVariant);
  if (nativeApplicationId !== expectedApplicationId) {
    fail(
      `${actualVariant} native applicationId must be ${expectedApplicationId} (got: ${nativeApplicationId})`
    );
  }
  if (!/versionCode\s+2/.test(gradle) || !/versionName\s+"1\.1\.0"/.test(gradle)) {
    fail('generated android version identity drifted from 1.1.0 / 2');
  }
  ok(
    `generated Gradle applicationId matches ${actualVariant} identity ${expectedApplicationId}`
  );
} else if (stage === 'source') {
  ok('source stage does not claim generated native artifacts');
}

const mergedManifest = path.join(
  ROOT,
  'android',
  'app',
  'build',
  'intermediates',
  'merged_manifests',
  'release',
  'processReleaseManifest',
  'AndroidManifest.xml'
);
if (stage === 'release' && !fs.existsSync(mergedManifest)) {
  fail('stage release requires the merged release AndroidManifest.xml');
}
if (stage === 'release') {
  const manifest = fs.readFileSync(mergedManifest, 'utf8');
  if (!manifest.includes('android:targetSdkVersion="36"')) {
    fail('merged release manifest targetSdkVersion is not 36');
  }
  if (!manifest.includes('android:minSdkVersion="24"')) {
    fail('merged release manifest minSdkVersion is not 24');
  }
  for (const permission of FORBIDDEN_PERMISSIONS) {
    if (manifest.includes(`android:name="${permission}"`)) {
      fail(`merged manifest still declares ${permission}`);
    }
  }
  if (
    manifest.includes('android.permission.SYSTEM_ALERT_WINDOW') &&
    !manifest.includes('tools:node="remove"')
  ) {
    fail('SYSTEM_ALERT_WINDOW must stay removed from the merged manifest');
  }
  ok('release stage merged manifest is target API 36 without extra sensitive permissions');
} else {
  ok(`${stage} stage does not claim a merged release manifest`);
}

void actualVariant;
console.log(`validate:release-config PASS — ${storeId} stage=${stage}`);

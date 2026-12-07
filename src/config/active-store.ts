/**
 * Runtime accessor for the active store configuration.
 * Build-time APP_STORE is embedded into Expo `extra.storeId`.
 *
 * Production / QA runtimes MUST have an explicit storeId. Development may
 * fall back to RuStore so local Metro sessions keep the current RuStore path.
 *
 * Pattern adapted from bloodPressureDiaryRuStore `src/config/active-store.ts`
 * and shiftCalendarRuStore `src/config/active-store.ts`.
 */

import Constants from 'expo-constants';

import {
  getStoreConfig,
  resolveStoreConfig,
  resolveStoreId,
  type StoreConfig,
  type StoreId,
} from './store';

let testOverride: StoreId | null = null;
let variantTestOverride: string | null | undefined;

/** Test-only override so Jest can pin a store without Expo Constants. */
export function setActiveStoreIdForTests(storeId: StoreId | null): void {
  testOverride = storeId;
}

/** Test-only override for APP_VARIANT / extra.appVariant. */
export function setActiveAppVariantForTests(
  variant: string | null | undefined
): void {
  variantTestOverride = variant;
}

function readEmbeddedExtra():
  | { storeId?: string; appVariant?: string }
  | undefined {
  return Constants.expoConfig?.extra as
    | { storeId?: string; appVariant?: string }
    | undefined;
}

function readEmbeddedStoreId(): string | undefined {
  return readEmbeddedExtra()?.storeId;
}

function readEmbeddedAppVariant(): string | undefined {
  if (variantTestOverride !== undefined) {
    return variantTestOverride ?? undefined;
  }
  return readEmbeddedExtra()?.appVariant;
}

/**
 * True when the JS runtime must fail closed without an explicit APP_STORE.
 * Covers production/QA prebuild and any release bundle where `__DEV__ === false`.
 */
export function requiresExplicitStoreId(
  appVariant: string | undefined = readEmbeddedAppVariant(),
  isDev: boolean = typeof __DEV__ === 'boolean' ? __DEV__ : true
): boolean {
  if (appVariant === 'production' || appVariant === 'qa') {
    return true;
  }
  if (
    typeof process !== 'undefined' &&
    (process.env.APP_VARIANT === 'production' ||
      process.env.APP_VARIANT === 'qa')
  ) {
    return true;
  }
  if (isDev === false) {
    return true;
  }
  return false;
}

/** Active Expo variant: development, qa, or production. */
export function getActiveAppVariant(): 'development' | 'qa' | 'production' {
  const embedded = readEmbeddedAppVariant();
  if (embedded === 'production' || embedded === 'qa') {
    return embedded;
  }
  if (
    typeof process !== 'undefined' &&
    (process.env.APP_VARIANT === 'production' ||
      process.env.APP_VARIANT === 'qa')
  ) {
    return process.env.APP_VARIANT;
  }
  return 'development';
}

/** True for isolated QA APKs that must use demo ads and a separate applicationId. */
export function isQaAppVariant(): boolean {
  return getActiveAppVariant() === 'qa';
}

/** Resolves the active store for the running JS bundle. */
export function getActiveStoreId(): StoreId {
  if (testOverride) {
    return testOverride;
  }
  const embedded = readEmbeddedStoreId();
  const env =
    typeof process !== 'undefined' ? process.env.APP_STORE : undefined;
  return resolveStoreId(embedded ?? env, {
    requireExplicit: requiresExplicitStoreId(),
    developmentDefault: 'rustore',
  });
}

/** Full store config for the active build. */
export function getActiveStoreConfig(): StoreConfig {
  if (testOverride) {
    return getStoreConfig(testOverride);
  }
  const embedded = readEmbeddedStoreId();
  const env =
    typeof process !== 'undefined' ? process.env.APP_STORE : undefined;
  return resolveStoreConfig(embedded ?? env, {
    requireExplicit: requiresExplicitStoreId(),
    developmentDefault: 'rustore',
  });
}

/** True when this store flavor may initialize Yandex Mobile Ads. */
export function areStoreAdsEnabled(): boolean {
  return getActiveStoreConfig().optionalAdsEnabled;
}

/** True when this store flavor may initialize AppMetrica. */
export function areStoreAnalyticsEnabled(): boolean {
  return getActiveStoreConfig().optionalAnalyticsEnabled;
}

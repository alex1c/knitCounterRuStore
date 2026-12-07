/**
 * Production AppMetrica + Yandex Mobile Ads identifiers.
 *
 * Release builds must resolve ONLY to these IDs — never demo/test units.
 */

import Constants from 'expo-constants';

import { isQaAppVariant } from '@/config/active-store';

/** AppMetrica production API key. */
export const APPMETRICA_API_KEY = '88e67439-1cd0-4a11-86d4-801bb1abf30a';

/** Yandex Advertising Network application id (informational). */
export const YANDEX_APP_ID = '19973799';

/**
 * Banner placement groups → production unit IDs.
 */
export const BANNER_PLACEMENTS = {
  projects: 'R-M-19973799-1',
  yarn: 'R-M-19973799-2',
  calculators: 'R-M-19973799-3',
  knitting: 'R-M-19973799-5',
  documents: 'R-M-19973799-6',
} as const;

/** Knit-screen sticky banner. Enabled by default; layout reserves the slot. */
export const KNIT_SCREEN_BANNER_ENABLED = true;

/** Pattern/document viewer sticky banner. Enabled by default. */
export const DOCUMENT_VIEWER_BANNER_ENABLED = true;

/**
 * Temporary 1.1.0 mitigation for open defect QA-FS-01.
 * Keep interstitial IDs, cooldown, cap, and lifecycle code for a later re-enable.
 */
export const INTERSTITIAL_ENABLED = false;

/** Test-only override. Production always follows INTERSTITIAL_ENABLED. */
let interstitialEnabledForTests: boolean | null = null;

/** True when interstitial create/preload/request/show may run. */
export function isInterstitialEnabled(): boolean {
  return interstitialEnabledForTests ?? INTERSTITIAL_ENABLED;
}

/** Lets preserved lifecycle tests exercise the disabled-by-default path. */
export function setInterstitialEnabledForTests(
  enabled: boolean | null
): void {
  if (process.env.NODE_ENV !== 'test') return;
  interstitialEnabledForTests = enabled;
}

/** Official Yandex demo units for __DEV__ / ordinary QA only. */
export const YANDEX_DEMO_AD_UNITS = {
  banner: 'demo-banner-yandex',
  interstitial: 'demo-interstitial-yandex',
} as const;

export type BannerPlacement = keyof typeof BANNER_PLACEMENTS;

/** Production interstitial unit. */
export const INTERSTITIAL_AD_UNIT_ID = 'R-M-19973799-4';

/** Known Yandex demo/test unit IDs — must never appear in production resolution. */
export const FORBIDDEN_DEMO_AD_UNIT_IDS = [
  'demo-banner-yandex',
  'demo-interstitial-yandex',
  'demo-rewarded-yandex',
  'demo-appopen-yandex',
] as const;

/**
 * Interstitial eligibility policy (Phase R1).
 * First cold launch is protected; later natural leaves use a short cooldown.
 */
export const INTERSTITIAL_POLICY = {
  minAppSessions: 2,
  maxPerSession: 2,
  cooldownMs: 90 * 1000,
  calculatorTriggerCount: 3,
} as const;

/** Bounded banner remount delays after a failed load. */
export const BANNER_RETRY_DELAYS_MS = [30_000, 60_000, 120_000] as const;
export const BANNER_MAX_AUTO_RETRIES = BANNER_RETRY_DELAYS_MS.length;

/** Settings keys for monetization persistence (excluded from backup semantics). */
export const MONETIZATION_SETTING_KEYS = {
  appSessionCount: 'monetization.app_session_count',
  lastInterstitialAt: 'monetization.last_interstitial_at',
} as const;

/** True when running a production/release client build. */
export function isProductionClient(): boolean {
  return !__DEV__;
}

/**
 * True when runtime ad units must stay on official Yandex demo IDs.
 * Isolated QA APKs use demo IDs even though `__DEV__` is false.
 */
export function shouldUseDemoAdUnits(
  production = isProductionClient()
): boolean {
  return isQaAppVariant() || !production;
}

/**
 * Resolves the production banner unit for a placement.
 * Never falls back to demo IDs.
 */
export function resolveBannerUnitId(placement: BannerPlacement): string {
  const unitId = BANNER_PLACEMENTS[placement];
  assertProductionAdUnit(unitId);
  return unitId;
}

/** Resolves the production interstitial unit. */
export function resolveInterstitialUnitId(): string {
  assertProductionAdUnit(INTERSTITIAL_AD_UNIT_ID);
  return INTERSTITIAL_AD_UNIT_ID;
}

/**
 * Runtime banner unit: production IDs in release, official demo IDs in DEV/QA.
 */
export function resolveRuntimeBannerUnitId(
  placement: BannerPlacement,
  production = isProductionClient()
): string {
  if (shouldUseDemoAdUnits(production)) {
    return YANDEX_DEMO_AD_UNITS.banner;
  }
  return resolveBannerUnitId(placement);
}

/**
 * Runtime interstitial unit: production ID in release, official demo ID in DEV/QA.
 */
export function resolveRuntimeInterstitialUnitId(
  production = isProductionClient()
): string {
  if (shouldUseDemoAdUnits(production)) {
    return YANDEX_DEMO_AD_UNITS.interstitial;
  }
  return resolveInterstitialUnitId();
}

function assertProductionAdUnit(unitId: string): void {
  if (
    FORBIDDEN_DEMO_AD_UNIT_IDS.includes(
      unitId as (typeof FORBIDDEN_DEMO_AD_UNIT_IDS)[number]
    )
  ) {
    throw new Error('Demo/test ad unit must not be used');
  }
  if (isProductionClient() && !unitId.startsWith('R-M-19973799-')) {
    throw new Error(`Unexpected production ad unit: ${unitId}`);
  }
}

/** App version string for analytics properties. */
export function getAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.1.0';
}

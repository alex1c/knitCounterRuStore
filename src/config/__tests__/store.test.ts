/**
 * Multi-store resolution and Play SDK gates for G2.1.
 */

import {
  ANDROID_PACKAGE_ID,
  QA_APPLICATION_ID,
  STORE_CONFIGS,
  getStoreConfig,
  resolveStoreConfig,
  resolveStoreId,
} from '@/config/store';
import {
  areStoreAdsEnabled,
  areStoreAnalyticsEnabled,
  getActiveStoreId,
  requiresExplicitStoreId,
  setActiveAppVariantForTests,
  setActiveStoreIdForTests,
} from '@/config/active-store';
import { releaseConfig, releaseIdentity } from '@/config/release';
import {
  BACKUP_FORMAT_VERSION,
} from '@/backup/constants';
import { CURRENT_SCHEMA_VERSION } from '@/db/migrations';
import { resolveAppVariant } from '@/config/variant';
import {
  INTERSTITIAL_ENABLED,
  isInterstitialEnabled,
  resolveBannerUnitId,
  resolveRuntimeBannerUnitId,
} from '@/monetization/config';

describe('APP_STORE resolution', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('accepts rustore and googleplay', () => {
    expect(resolveStoreId('rustore')).toBe('rustore');
    expect(resolveStoreId('googleplay')).toBe('googleplay');
    expect(resolveStoreId(' GooglePlay ')).toBe('googleplay');
  });

  it('defaults to rustore in development when APP_STORE is unset', () => {
    expect(resolveStoreId(undefined)).toBe('rustore');
    expect(resolveStoreId('')).toBe('rustore');
  });

  it('fails closed in production when APP_STORE is missing or invalid', () => {
    expect(() =>
      resolveStoreId(undefined, { requireExplicit: true })
    ).toThrow(/APP_STORE must be/);
    expect(() =>
      resolveStoreId('amazon', { requireExplicit: true })
    ).toThrow(/APP_STORE must be/);
  });

  it('rejects unknown store values even in development', () => {
    expect(() => resolveStoreId('amazon')).toThrow(/Invalid APP_STORE/);
  });
});

describe('store configs', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    setActiveAppVariantForTests('development');
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    setActiveStoreIdForTests(null);
    setActiveAppVariantForTests(undefined);
  });

  it('keeps the published applicationId on both stores', () => {
    expect(ANDROID_PACKAGE_ID).toBe('com.calculatorplatform.knitcounter');
    expect(releaseIdentity.androidPackage).toBe(ANDROID_PACKAGE_ID);
    expect(QA_APPLICATION_ID).toBe('com.calculatorplatform.knitcounter.qa');
  });

  it('keeps RuStore ads and analytics enabled with the current listing URLs', () => {
    const rustore = getStoreConfig('rustore');
    expect(rustore.optionalAdsEnabled).toBe(true);
    expect(rustore.optionalAnalyticsEnabled).toBe(true);
    expect(rustore.appUrl).toContain('rustore.ru/catalog/app/');
    expect(rustore.privacyPolicyUrl).toBe(
      'https://forest-music.ru/privacy/knitcounter/ru.html'
    );
    expect(resolveBannerUnitId('projects')).toBe('R-M-19973799-1');
    expect(resolveBannerUnitId('knitting')).toBe('R-M-19973799-5');
  });

  it('enables Google Play ads and analytics after G2.5.6c', () => {
    const play = resolveStoreConfig('googleplay', { requireExplicit: true });
    expect(play.optionalAdsEnabled).toBe(true);
    expect(play.optionalAnalyticsEnabled).toBe(true);
    expect(play.appUrlVerifiedLive).toBe(false);
    expect(play.storeCtaUrl).toBeNull();
    expect(play.privacyPolicyUrl).toBe(
      'https://forest-music.ru/privacy/knitcounter/'
    );
  });

  it('exposes Play gates through the active store helpers', () => {
    setActiveStoreIdForTests('googleplay');
    expect(getActiveStoreId()).toBe('googleplay');
    expect(areStoreAdsEnabled()).toBe(true);
    expect(areStoreAnalyticsEnabled()).toBe(true);
    expect(releaseConfig.optionalAdsEnabled).toBe(true);
    expect(releaseConfig.storeId).toBe('googleplay');
  });

  it('keeps QA analytics no-op even when Play store analytics gate is open', () => {
    setActiveStoreIdForTests('googleplay');
    setActiveAppVariantForTests('qa');
    expect(areStoreAdsEnabled()).toBe(true);
    expect(areStoreAnalyticsEnabled()).toBe(false);
  });

  it('keeps interstitial disabled for both stores', () => {
    expect(INTERSTITIAL_ENABLED).toBe(false);
    expect(isInterstitialEnabled()).toBe(false);
    expect(STORE_CONFIGS.rustore.storeId).toBe('rustore');
    expect(STORE_CONFIGS.googleplay.storeId).toBe('googleplay');
  });

  it('uses demo banner IDs for isolated QA even in a release client', () => {
    setActiveAppVariantForTests('qa');
    expect(resolveRuntimeBannerUnitId('knitting', true)).toBe(
      'demo-banner-yandex'
    );
  });

  it('requires an explicit store for production and QA variants', () => {
    expect(requiresExplicitStoreId('production', true)).toBe(true);
    expect(requiresExplicitStoreId('qa', true)).toBe(true);
    expect(requiresExplicitStoreId('development', true)).toBe(false);
    expect(requiresExplicitStoreId('development', false)).toBe(true);
  });

  it('rejects unknown APP_VARIANT values, including typos', () => {
    expect(() => resolveAppVariant('prodution')).toThrow(/Invalid APP_VARIANT/);
    expect(() =>
      resolveAppVariant(undefined, { requireExplicit: true })
    ).toThrow(/APP_VARIANT must be/);
    expect(resolveAppVariant('development')).toBe('development');
  });

  it('does not change SQLite schema 6 or backup format 1', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(6);
    expect(BACKUP_FORMAT_VERSION).toBe(1);
  });
});

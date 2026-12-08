/**
 * Unit tests for monetization config + interstitial eligibility helpers.
 */

import {
  setActiveAppVariantForTests,
  setActiveStoreIdForTests,
} from '@/config/active-store';
import {
  BANNER_PLACEMENTS,
  DOCUMENT_VIEWER_BANNER_ENABLED,
  FORBIDDEN_DEMO_AD_UNIT_IDS,
  GOOGLEPLAY_BANNER_PLACEMENTS,
  GOOGLEPLAY_INTERSTITIAL_AD_UNIT_ID,
  INTERSTITIAL_AD_UNIT_ID,
  INTERSTITIAL_ENABLED,
  INTERSTITIAL_POLICY,
  KNIT_SCREEN_BANNER_ENABLED,
  isInterstitialEnabled,
  YANDEX_DEMO_AD_UNITS,
  resolveBannerUnitId,
  resolveInterstitialUnitId,
  resolveRuntimeBannerUnitId,
  resolveRuntimeInterstitialUnitId,
} from '@/monetization/config';
import { isMonetizationSettingsKey } from '@/monetization/MonetizationSettings';
import { __testBuckets } from '@/services/AnalyticsService';
import { KnittingActivityGate } from '@/monetization/KnittingActivityGate';
import { CriticalOperationGate } from '@/monetization/CriticalOperationGate';

describe('monetization production IDs', () => {
  afterEach(() => {
    setActiveStoreIdForTests(null);
    setActiveAppVariantForTests(undefined);
  });

  it('maps RuStore banner placements to production units', () => {
    setActiveStoreIdForTests('rustore');
    expect(resolveBannerUnitId('projects')).toBe('R-M-19973799-1');
    expect(resolveBannerUnitId('yarn')).toBe('R-M-19973799-2');
    expect(resolveBannerUnitId('calculators')).toBe('R-M-19973799-3');
    expect(resolveBannerUnitId('knitting')).toBe('R-M-19973799-5');
    expect(resolveBannerUnitId('documents')).toBe('R-M-19973799-6');
    expect(resolveInterstitialUnitId()).toBe('R-M-19973799-4');
  });

  it('maps Google Play banner placements to owner production units', () => {
    setActiveStoreIdForTests('googleplay');
    expect(resolveBannerUnitId('projects')).toBe('R-M-19973799-7');
    expect(resolveBannerUnitId('yarn')).toBe('R-M-19973799-8');
    expect(resolveBannerUnitId('calculators')).toBe('R-M-19973799-9');
    expect(resolveBannerUnitId('knitting')).toBe('R-M-19973799-10');
    expect(resolveBannerUnitId('documents')).toBe('R-M-19973799-11');
    expect(resolveInterstitialUnitId()).toBe('R-M-19973799-12');
    expect(GOOGLEPLAY_INTERSTITIAL_AD_UNIT_ID).toBe('R-M-19973799-12');
  });

  it('keeps knit and document banners enabled by default', () => {
    expect(KNIT_SCREEN_BANNER_ENABLED).toBe(true);
    expect(DOCUMENT_VIEWER_BANNER_ENABLED).toBe(true);
  });

  it('keeps interstitial disabled for the 1.1.0 QA-FS-01 mitigation', () => {
    expect(INTERSTITIAL_ENABLED).toBe(false);
    expect(isInterstitialEnabled()).toBe(false);
    expect(INTERSTITIAL_AD_UNIT_ID).toBe('R-M-19973799-4');
  });

  it('uses official demo units outside production and production IDs in release', () => {
    setActiveStoreIdForTests('rustore');
    expect(resolveRuntimeBannerUnitId('knitting', false)).toBe(
      YANDEX_DEMO_AD_UNITS.banner
    );
    expect(resolveRuntimeBannerUnitId('documents', false)).toBe(
      'demo-banner-yandex'
    );
    expect(resolveRuntimeInterstitialUnitId(false)).toBe(
      'demo-interstitial-yandex'
    );
    expect(resolveRuntimeBannerUnitId('knitting', true)).toBe(
      'R-M-19973799-5'
    );
    expect(resolveRuntimeBannerUnitId('documents', true)).toBe(
      'R-M-19973799-6'
    );
    expect(resolveRuntimeBannerUnitId('projects', true)).toBe(
      'R-M-19973799-1'
    );
    expect(resolveRuntimeInterstitialUnitId(true)).toBe('R-M-19973799-4');

    setActiveStoreIdForTests('googleplay');
    expect(resolveRuntimeBannerUnitId('knitting', true)).toBe(
      'R-M-19973799-10'
    );
    expect(resolveRuntimeBannerUnitId('documents', true)).toBe(
      'R-M-19973799-11'
    );
    expect(resolveRuntimeInterstitialUnitId(true)).toBe('R-M-19973799-12');
  });

  it('keeps QA on official demo banner IDs for both stores', () => {
    setActiveAppVariantForTests('qa');
    setActiveStoreIdForTests('googleplay');
    expect(resolveRuntimeBannerUnitId('projects', true)).toBe(
      'demo-banner-yandex'
    );
    setActiveStoreIdForTests('rustore');
    expect(resolveRuntimeBannerUnitId('knitting', true)).toBe(
      'demo-banner-yandex'
    );
  });

  it('does not use known demo unit IDs', () => {
    const all = [
      ...Object.values(BANNER_PLACEMENTS),
      ...Object.values(GOOGLEPLAY_BANNER_PLACEMENTS),
      INTERSTITIAL_AD_UNIT_ID,
      GOOGLEPLAY_INTERSTITIAL_AD_UNIT_ID,
    ];
    for (const id of all) {
      expect(FORBIDDEN_DEMO_AD_UNIT_IDS).not.toContain(id);
    }
  });

  it('uses the Phase R1 interstitial policy values', () => {
    expect(INTERSTITIAL_POLICY.minAppSessions).toBe(2);
    expect(INTERSTITIAL_POLICY.maxPerSession).toBe(2);
    expect(INTERSTITIAL_POLICY.cooldownMs).toBe(90 * 1000);
    expect(INTERSTITIAL_POLICY.calculatorTriggerCount).toBe(3);
  });
});

describe('monetization settings keys', () => {
  it('detects monetization.* keys for backup filtering', () => {
    expect(isMonetizationSettingsKey('monetization.app_session_count')).toBe(
      true
    );
    expect(isMonetizationSettingsKey('activeProjectId')).toBe(false);
  });
});

describe('analytics buckets', () => {
  it('maps duration and rows without raw values escaping', () => {
    expect(__testBuckets.durationBucket(60)).toBe('under_10m');
    expect(__testBuckets.durationBucket(15 * 60)).toBe('10_30m');
    expect(__testBuckets.durationBucket(45 * 60)).toBe('30_60m');
    expect(__testBuckets.durationBucket(90 * 60)).toBe('60m_plus');
    expect(__testBuckets.rowsBucket(5)).toBe('1_10');
    expect(__testBuckets.rowsBucket(20)).toBe('11_30');
    expect(__testBuckets.rowsBucket(50)).toBe('31_100');
    expect(__testBuckets.rowsBucket(200)).toBe('100_plus');
  });
});

describe('active knitting interstitial gate', () => {
  afterEach(() => {
    KnittingActivityGate.setOnKnitScreen(false);
    KnittingActivityGate.setActiveTimer(null);
    KnittingActivityGate.bindPersistedTimerCheck(() => false);
  });

  it('blocks from persisted session state even away from knit route', () => {
    KnittingActivityGate.bindPersistedTimerCheck(() => true);
    expect(KnittingActivityGate.isBlocked()).toBe(true);
  });

  it('fails closed when persisted session state cannot be read', () => {
    KnittingActivityGate.bindPersistedTimerCheck(() => {
      throw new Error('db unavailable');
    });
    expect(KnittingActivityGate.isBlocked()).toBe(true);
  });

  it('blocks interstitial during backup or import', () => {
    CriticalOperationGate.setBackupBusy(true);
    expect(KnittingActivityGate.isBlocked()).toBe(true);
    CriticalOperationGate.setBackupBusy(false);
    CriticalOperationGate.setImportBusy(true);
    expect(KnittingActivityGate.isBlocked()).toBe(true);
    CriticalOperationGate.resetForTests();
  });
});

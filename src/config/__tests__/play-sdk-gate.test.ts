/**
 * Google Play SDK init follows store gates + consent (G2.5.6c activation).
 */

import AppMetrica from '@appmetrica/react-native-analytics';
import { MobileAds } from 'yandex-mobile-ads';

import {
  setActiveAppVariantForTests,
  setActiveStoreIdForTests,
} from '@/config/active-store';
import { initializeYandexAds } from '@/monetization/ads/yandexAdsNative';
import {
  acknowledgeMonetizationNotice,
  bootstrapConsent,
  setAnalyticsDecision,
  setPersonalizationDecision,
  __resetConsentControllerForTests,
} from '@/privacy/consent-controller';
import { __resetConsentSettingsForTests } from '@/privacy/consent-persistence';
import { resetSdkConsentBridgeForTests } from '@/privacy/sdk-consent-bridge';
import {
  Analytics,
  initAnalytics,
  resetAnalyticsForTests,
} from '@/services/AnalyticsService';
import type { SettingsRepository } from '@/repositories/SettingsRepository';

function memorySettings(): SettingsRepository {
  const map = new Map<string, string>();
  return {
    getSetting(key: string) {
      const value = map.get(key);
      return value == null
        ? null
        : { key, value, updatedAt: new Date().toISOString() };
    },
    listSettings() {
      return [];
    },
    setSetting(key: string, value: string) {
      map.set(key, value);
      return { key, value, updatedAt: new Date().toISOString() };
    },
    deleteSetting(key: string) {
      map.delete(key);
    },
  } as unknown as SettingsRepository;
}

describe('Play SDK initialization gates', () => {
  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
    resetAnalyticsForTests();
    __resetConsentControllerForTests();
    __resetConsentSettingsForTests();
    resetSdkConsentBridgeForTests();
    setActiveAppVariantForTests('production');
  });

  afterEach(() => {
    resetAnalyticsForTests();
    __resetConsentControllerForTests();
    __resetConsentSettingsForTests();
    resetSdkConsentBridgeForTests();
    setActiveStoreIdForTests(null);
    setActiveAppVariantForTests(undefined);
    jest.clearAllMocks();
  });

  it('initializes Yandex ads on RuStore after notice (NPA until personalization grant)', async () => {
    setActiveStoreIdForTests('rustore');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice();
    await expect(
      initializeYandexAds({ userConsent: false, mayInitialize: true })
    ).resolves.toBe(true);
    expect(MobileAds.initialize).toHaveBeenCalled();
    expect(MobileAds.setLocationConsent).toHaveBeenCalledWith(false);
    expect(MobileAds.setUserConsent).toHaveBeenCalledWith(false);
  });

  it('initializes Yandex ads on Google Play after notice (NPA until personalization grant)', async () => {
    setActiveStoreIdForTests('googleplay');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice();
    await expect(
      initializeYandexAds({ userConsent: false, mayInitialize: true })
    ).resolves.toBe(true);
    expect(MobileAds.initialize).toHaveBeenCalled();
    expect(MobileAds.setLocationConsent).toHaveBeenCalledWith(false);
    expect(MobileAds.setUserConsent).toHaveBeenCalledWith(false);
  });

  it('initializes AppMetrica on RuStore only after explicit analytics grant', async () => {
    setActiveStoreIdForTests('rustore');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice();
    await setPersonalizationDecision('granted');
    await setAnalyticsDecision('granted');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).toHaveBeenCalled();
    expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(true);
    expect(AppMetrica.reportEvent).toHaveBeenCalled();
  });

  it('initializes AppMetrica on Google Play only after explicit analytics grant', async () => {
    setActiveStoreIdForTests('googleplay');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice();
    await setAnalyticsDecision('granted');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).toHaveBeenCalled();
    expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(true);
    expect(AppMetrica.reportEvent).toHaveBeenCalled();
  });

  it('keeps AppMetrica no-op on Play QA even after analytics grant', async () => {
    setActiveStoreIdForTests('googleplay');
    setActiveAppVariantForTests('qa');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice();
    await setAnalyticsDecision('granted');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });
});

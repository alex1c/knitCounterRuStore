/**
 * Google Play must not initialize ads or analytics before owner activation.
 * RuStore may initialize only after consent allows serving.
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

  it('initializes Yandex ads on the RuStore flavor after consent', async () => {
    setActiveStoreIdForTests('rustore');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice({ grantAnalytics: true });
    await expect(
      initializeYandexAds({ userConsent: true, mayInitialize: true })
    ).resolves.toBe(true);
    expect(MobileAds.initialize).toHaveBeenCalled();
    expect(MobileAds.setLocationConsent).toHaveBeenCalledWith(false);
  });

  it('does not initialize Yandex ads on the Google Play flavor', async () => {
    setActiveStoreIdForTests('googleplay');
    await expect(
      initializeYandexAds({ userConsent: true, mayInitialize: true })
    ).resolves.toBe(false);
    expect(MobileAds.initialize).not.toHaveBeenCalled();
    expect(MobileAds.setUserConsent).not.toHaveBeenCalled();
  });

  it('initializes AppMetrica on the RuStore flavor after analytics grant', async () => {
    setActiveStoreIdForTests('rustore');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice({ grantAnalytics: true });
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).toHaveBeenCalled();
    expect(AppMetrica.reportEvent).toHaveBeenCalled();
  });

  it('does not initialize or report AppMetrica on the Google Play flavor', async () => {
    setActiveStoreIdForTests('googleplay');
    const settings = memorySettings();
    bootstrapConsent(settings);
    await acknowledgeMonetizationNotice({ grantAnalytics: true });
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });
});

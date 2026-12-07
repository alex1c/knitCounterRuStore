/**
 * Google Play must not initialize ads or analytics before G2.5.
 */

import AppMetrica from '@appmetrica/react-native-analytics';
import { MobileAds } from 'yandex-mobile-ads';

import {
  setActiveAppVariantForTests,
  setActiveStoreIdForTests,
} from '@/config/active-store';
import { initializeYandexAds } from '@/monetization/ads/yandexAdsNative';
import {
  Analytics,
  initAnalytics,
  resetAnalyticsForTests,
} from '@/services/AnalyticsService';

describe('Play SDK initialization gates', () => {
  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    resetAnalyticsForTests();
    setActiveAppVariantForTests('production');
  });

  afterEach(() => {
    resetAnalyticsForTests();
    setActiveStoreIdForTests(null);
    setActiveAppVariantForTests(undefined);
    jest.clearAllMocks();
  });

  it('initializes Yandex ads on the RuStore flavor', async () => {
    setActiveStoreIdForTests('rustore');
    await expect(initializeYandexAds()).resolves.toBe(true);
    expect(MobileAds.initialize).toHaveBeenCalled();
  });

  it('does not initialize Yandex ads on the Google Play flavor', async () => {
    setActiveStoreIdForTests('googleplay');
    await expect(initializeYandexAds()).resolves.toBe(false);
    expect(MobileAds.initialize).not.toHaveBeenCalled();
    expect(MobileAds.setUserConsent).not.toHaveBeenCalled();
  });

  it('initializes AppMetrica on the RuStore flavor', () => {
    setActiveStoreIdForTests('rustore');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).toHaveBeenCalled();
    expect(AppMetrica.reportEvent).toHaveBeenCalled();
  });

  it('does not initialize or report AppMetrica on the Google Play flavor', () => {
    setActiveStoreIdForTests('googleplay');
    initAnalytics();
    Analytics.appOpen();
    expect(AppMetrica.activate).not.toHaveBeenCalled();
    expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
  });
});

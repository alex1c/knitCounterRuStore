/**
 * Phase R3.2.3 — disabled interstitial must not touch the native SDK
 * and must not hold navigation on a fullscreen wait.
 */

import {
  DOCUMENT_VIEWER_BANNER_ENABLED,
  INTERSTITIAL_ENABLED,
  KNIT_SCREEN_BANNER_ENABLED,
  isInterstitialEnabled,
  setInterstitialEnabledForTests,
} from '@/monetization/config';
import {
  injectReadyInterstitialForTests,
  preloadInterstitialAd,
  presentReadyInterstitial,
  resetInterstitialStoreForTests,
  setInterstitialRuntimeReady,
} from '@/monetization/ads/interstitialReadyStore';
import {
  __resetYandexAdsCacheForTests,
  __setYandexAdsModuleForTests,
  type YandexAdsBridge,
} from '@/monetization/ads/yandexAdsNative';
import { InterstitialAdService } from '@/services/InterstitialAdService';

function createBridge(): {
  bridge: YandexAdsBridge;
  create: jest.Mock;
  loadAd: jest.Mock;
  show: jest.Mock;
} {
  const show = jest.fn(async () => undefined);
  const loadAd = jest.fn(async () => ({
    show,
    onAdShown: null,
    onAdImpression: null,
    onAdDismissed: null,
    onAdFailedToShow: null,
  }));
  const create = jest.fn(async () => ({
    cancelLoading: jest.fn(async () => undefined),
    loadAd,
  }));
  const bridge = {
    MobileAds: {
      initialize: jest.fn(async () => undefined),
      enableLogging: jest.fn(),
      enableDebugErrorIndicator: jest.fn(),
      setUserConsent: jest.fn(),
      setLocationConsent: jest.fn(),
      setAgeRestrictedUser: jest.fn(),
    },
    BannerView: () => null,
    BannerAdSize: {
      stickySize: jest.fn(async () => ({ width: 320, height: 50 })),
    },
    InterstitialAdLoader: { create },
  } as unknown as YandexAdsBridge;
  return { bridge, create, loadAd, show };
}

describe('R3.2.3 banner-only interstitial mitigation', () => {
  afterEach(() => {
    setInterstitialEnabledForTests(null);
    resetInterstitialStoreForTests();
    InterstitialAdService.__resetForTests();
    __resetYandexAdsCacheForTests();
    jest.useRealTimers();
  });

  it('keeps banners on and interstitial off by default', () => {
    expect(INTERSTITIAL_ENABLED).toBe(false);
    expect(isInterstitialEnabled()).toBe(false);
    expect(KNIT_SCREEN_BANNER_ENABLED).toBe(true);
    expect(DOCUMENT_VIEWER_BANNER_ENABLED).toBe(true);
  });

  it('does not create, preload, request, or show a native interstitial', async () => {
    jest.useFakeTimers();
    const native = createBridge();
    __setYandexAdsModuleForTests(native.bridge);
    resetInterstitialStoreForTests();
    InterstitialAdService.__resetForTests();

    await InterstitialAdService.bootstrap(3);
    jest.advanceTimersByTime(3000);
    await InterstitialAdService.preload();
    preloadInterstitialAd({ force: true });
    setInterstitialRuntimeReady(true);
    InterstitialAdService.setAppActive(true);

    InterstitialAdService.__devForceEligibilityState({
      sessionCount: 3,
      shownThisSession: 0,
      sdkReady: true,
      appActive: true,
    });
    const injectedShow = jest.fn(async () => undefined);
    injectReadyInterstitialForTests({
      show: injectedShow,
      onAdShown: null,
      onAdImpression: null,
      onAdDismissed: null,
      onAdFailedToShow: null,
    });

    await expect(
      InterstitialAdService.tryShow('statistics_leave')
    ).resolves.toBe(false);
    await expect(
      presentReadyInterstitial({
        isOpportunityLive: () => true,
        trigger: 'knit_leave',
      })
    ).resolves.toEqual({
      kind: 'not_shown',
      reason: 'INTERSTITIAL_DISABLED',
      continuation: 'safe',
    });

    expect(native.bridge.MobileAds.initialize).toHaveBeenCalledTimes(1);
    expect(native.create).not.toHaveBeenCalled();
    expect(native.loadAd).not.toHaveBeenCalled();
    expect(native.show).not.toHaveBeenCalled();
    expect(injectedShow).not.toHaveBeenCalled();
  });

  it('returns from natural leave immediately so navigation is not blocked', async () => {
    const started = Date.now();
    await expect(
      InterstitialAdService.onProjectLeave()
    ).resolves.toBeUndefined();
    await expect(InterstitialAdService.onKnitLeave()).resolves.toBeUndefined();
    await expect(
      InterstitialAdService.onDocumentLeave()
    ).resolves.toBeUndefined();
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

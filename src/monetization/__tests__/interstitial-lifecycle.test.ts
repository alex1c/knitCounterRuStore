/**
 * Lifecycle / ownership regression tests for interstitial present.
 */

import { setInterstitialEnabledForTests } from '@/monetization/config';
import {
  presentInterstitialWithLifecycle,
  type InterstitialAdLike,
} from '@/monetization/ads/interstitialLifecycle';
import {
  injectReadyInterstitialForTests,
  isInterstitialShowUnsafe,
  presentReadyInterstitial,
  resetInterstitialStoreForTests,
  setInterstitialTimeoutsForTests,
} from '@/monetization/ads/interstitialReadyStore';

function createAd(overrides: Partial<InterstitialAdLike> = {}): InterstitialAdLike {
  return {
    show: jest.fn(async () => undefined),
    onAdShown: null,
    onAdImpression: null,
    onAdDismissed: null,
    onAdFailedToShow: null,
    ...overrides,
  };
}

describe('interstitial lifecycle', () => {
  beforeEach(() => {
    // Preserved lifecycle still runs when the release flag is turned back on.
    setInterstitialEnabledForTests(true);
  });

  afterEach(() => {
    setInterstitialEnabledForTests(null);
    resetInterstitialStoreForTests();
  });

  it('does not treat show() resolution as dismiss', async () => {
    const ad = createAd();
    const promise = presentInterstitialWithLifecycle(ad);
    await Promise.resolve();
    ad.onAdShown?.();
    ad.onAdImpression?.();
    let settled = false;
    void promise.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    ad.onAdDismissed?.();
    await expect(promise).resolves.toEqual({
      kind: 'dismissed',
      shown: true,
      impressed: true,
    });
  });

  it('dedupes repeated native callbacks', async () => {
    const shown = jest.fn();
    const ad = createAd();
    const promise = presentInterstitialWithLifecycle(ad, { onShown: shown });
    await Promise.resolve();
    ad.onAdShown?.();
    ad.onAdShown?.();
    ad.onAdDismissed?.();
    ad.onAdDismissed?.();
    await promise;
    expect(shown).toHaveBeenCalledTimes(1);
  });

  it('prevents a second present while fullscreen ownership is active', async () => {
    const ad = createAd();
    injectReadyInterstitialForTests(ad);
    const first = presentReadyInterstitial({
      isOpportunityLive: () => true,
      trigger: 'statistics_leave',
    });
    await Promise.resolve();
    expect(isInterstitialShowUnsafe()).toBe(true);
    const second = await presentReadyInterstitial({
      isOpportunityLive: () => true,
      trigger: 'knit_leave',
    });
    expect(second).toEqual({
      kind: 'not_shown',
      reason: 'FULLSCREEN_UNSAFE',
      continuation: 'unsafe',
    });
    ad.onAdShown?.();
    ad.onAdDismissed?.();
    await first;
    expect(isInterstitialShowUnsafe()).toBe(false);
  });

  it('marks missing terminal as unsafe and recovers on late dismiss', async () => {
    jest.useFakeTimers();
    setInterstitialTimeoutsForTests({ terminalTimeoutMs: 20 });
    const ad = createAd();
    injectReadyInterstitialForTests(ad);
    const pending = presentReadyInterstitial({
      isOpportunityLive: () => true,
      trigger: 'statistics_leave',
    });
    await Promise.resolve();
    jest.advanceTimersByTime(25);
    await expect(pending).resolves.toEqual({
      kind: 'fullscreen_unknown',
      continuation: 'unsafe',
      countTowardSessionCap: true,
    });
    expect(isInterstitialShowUnsafe()).toBe(true);
    ad.onAdDismissed?.();
    expect(isInterstitialShowUnsafe()).toBe(false);
    jest.useRealTimers();
  });
});

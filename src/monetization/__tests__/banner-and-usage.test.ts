/**
 * Banner retry/impression ownership and usage analytics dedupe.
 */

import { createBannerFocusSession } from '@/monetization/ads/bannerFocusSession';
import { createBannerImpressionGate } from '@/monetization/ads/bannerImpressionGate';
import { createBannerRetryScheduler } from '@/monetization/ads/bannerRetryScheduler';
import type { SettingsRepository } from '@/repositories/SettingsRepository';
import { Analytics } from '@/services/AnalyticsService';
import {
  bindUsageAnalytics,
  noteCounterUsed,
  noteGuideOpened,
  noteGuideSectionOpened,
  resetUsageAnalyticsForTests,
} from '@/services/UsageAnalytics';

jest.mock('@/services/AnalyticsService', () => ({
  Analytics: {
    counterFirstUsed: jest.fn(),
    counterUsed: jest.fn(),
    onboardingCompleted: jest.fn(),
    projectResumed: jest.fn(),
  },
}));

describe('banner retry and impression gate', () => {
  it('does not reset retry budget on blur/focus', () => {
    const retry = createBannerRetryScheduler([10, 20, 30]);
    const session = createBannerFocusSession();
    session.onFocus();
    session.markLoadStarted();
    session.markLoadFailed();
    retry.scheduleAfterFailure(() => undefined);
    expect(retry.getAttemptCount()).toBe(1);
    session.onBlur();
    session.markNativeReleased();
    const focus = session.onFocus();
    expect(focus.shouldStartLoad).toBe(false);
    expect(retry.getAttemptCount()).toBe(1);
    retry.dispose();
  });

  it('emits one impression per loaded creative', () => {
    const gate = createBannerImpressionGate();
    const owner = gate.createOwner(0);
    expect(gate.onLoaded(owner)).toBe(true);
    expect(gate.onImpression(owner)).toBe(true);
    expect(gate.onImpression(owner)).toBe(false);
    expect(gate.onLoaded(owner)).toBe(true);
    expect(gate.onImpression(owner)).toBe(true);
    gate.invalidate();
    expect(gate.onImpression(owner)).toBe(false);
  });
});

describe('usage analytics', () => {
  const store = new Map<string, string>();
  const settings = {
    getSetting: (key: string) =>
      store.has(key) ? { key, value: store.get(key)!, updatedAt: '' } : null,
    setSetting: (key: string, value: string) => {
      store.set(key, value);
      return { key, value, updatedAt: '' };
    },
  } as unknown as SettingsRepository;

  beforeEach(() => {
    store.clear();
    resetUsageAnalyticsForTests();
    bindUsageAnalytics(settings);
    jest.clearAllMocks();
  });

  it('fires counter_first_used once and counter_used once per session', () => {
    noteCounterUsed();
    noteCounterUsed();
    expect(Analytics.counterFirstUsed).toHaveBeenCalledTimes(1);
    expect(Analytics.counterUsed).toHaveBeenCalledTimes(1);
    resetUsageAnalyticsForTests();
    bindUsageAnalytics(settings);
    noteCounterUsed();
    expect(Analytics.counterFirstUsed).toHaveBeenCalledTimes(1);
    expect(Analytics.counterUsed).toHaveBeenCalledTimes(2);
  });

  it('fires onboarding_completed once after guide index and section', () => {
    noteGuideOpened();
    expect(Analytics.onboardingCompleted).not.toHaveBeenCalled();
    noteGuideSectionOpened();
    noteGuideSectionOpened();
    expect(Analytics.onboardingCompleted).toHaveBeenCalledTimes(1);
  });
});

/**
 * Phase R1 interstitial policy regression tests.
 */

import { evaluateInterstitialEligibility } from '@/monetization/interstitialPolicy';

const base = {
  trigger: 'statistics_leave' as const,
  sessionCount: 2,
  shownThisSession: 0,
  lastInterstitialAt: null as number | null,
  sdkReady: true,
  showInProgress: false,
  appActive: true,
  protectedFlow: false,
  adReady: true,
};

describe('interstitial policy R1', () => {
  it('blocks the first cold launch even when an ad is ready', () => {
    expect(
      evaluateInterstitialEligibility({ ...base, sessionCount: 1 })
    ).toEqual({ allowed: false, reason: 'FIRST_LAUNCH_SESSION' });
  });

  it('allows a natural leave from session 2 when the ad is ready', () => {
    expect(evaluateInterstitialEligibility(base)).toEqual({ allowed: true });
    expect(
      evaluateInterstitialEligibility({ ...base, trigger: 'project_leave' })
    ).toEqual({ allowed: true });
    expect(
      evaluateInterstitialEligibility({ ...base, trigger: 'document_leave' })
    ).toEqual({ allowed: true });
    expect(
      evaluateInterstitialEligibility({ ...base, trigger: 'calculator_leave' })
    ).toEqual({ allowed: true });
  });

  it('enforces the 90s cooldown and session cap of 2', () => {
    const now = 1_000_000;
    expect(
      evaluateInterstitialEligibility({
        ...base,
        lastInterstitialAt: now - 30_000,
        now,
      })
    ).toEqual({ allowed: false, reason: 'COOLDOWN' });
    expect(
      evaluateInterstitialEligibility({
        ...base,
        shownThisSession: 2,
      })
    ).toEqual({ allowed: false, reason: 'SESSION_CAP' });
  });

  it('never shows over knitting, import, restore, or background', () => {
    expect(
      evaluateInterstitialEligibility({ ...base, protectedFlow: true })
    ).toEqual({ allowed: false, reason: 'PROTECTED_FLOW' });
    expect(
      evaluateInterstitialEligibility({ ...base, appActive: false })
    ).toEqual({ allowed: false, reason: 'APP_BACKGROUND' });
  });

  it('skips immediately when the ad is not ready', () => {
    expect(
      evaluateInterstitialEligibility({ ...base, adReady: false })
    ).toEqual({ allowed: false, reason: 'AD_NOT_READY' });
  });

  it('rejects unsupported or in-flow triggers', () => {
    expect(
      evaluateInterstitialEligibility({ ...base, trigger: 'calculator' })
    ).toEqual({ allowed: false, reason: 'UNSUPPORTED_TRIGGER' });
  });
});

/**
 * Phase R3.1.1 — regression tests for targeted release defects.
 * Each case reproduces a Codex P2 before the production fix is applied.
 */

import initSqlJs from 'sql.js';

import appJson from '../app.json';
import {
  BACKUP_FORMAT_VERSION,
  SUPPORTED_SCHEMA_VERSION,
} from '@/backup/constants';
import {
  failQuickStart,
  finishQuickStartNavigation,
  isQuickStartInFlight,
  resetQuickStartLockForTests,
  tryBeginQuickStart,
} from '@/activation/quickStartLock';
import { shouldKeepReservedBannerSlot } from '@/components/ads/bannerSlot';
import { createBannerFocusSession } from '@/monetization/ads/bannerFocusSession';
import type { InterstitialAdLike } from '@/monetization/ads/interstitialLifecycle';
import {
  injectReadyInterstitialForTests,
  isInterstitialShowUnsafe,
  presentReadyInterstitial,
  resetInterstitialStoreForTests,
  setInterstitialTimeoutsForTests,
} from '@/monetization/ads/interstitialReadyStore';
import { setInterstitialEnabledForTests } from '@/monetization/config';
import {
  bindMonetizationSettings,
  getLastInterstitialAt,
} from '@/monetization/MonetizationSettings';
import { createDatabaseFromClient } from '@/db/database';
import { createSqlJsAdapter } from '@/db/sqlJsAdapter';
import type { SqlDatabase } from '@/db/types';
import { CURRENT_SCHEMA_VERSION } from '@/db/migrations';
import {
  ANDROID_APPLICATION_ID,
  APP_VERSION_NAME,
  PUBLISHED_VERSION_CODE,
  RELEASE_VERSION_CODE,
} from '@/release/version';
import {
  IN_APP_PRIVACY_HREF,
  PRIVACY_POLICY_MISMATCHES,
  PUBLISHED_PRIVACY_POLICY_URL,
  hasPublishedPrivacyPolicyUrl,
} from '@/privacy/policy';
import { SettingsRepository } from '@/repositories/SettingsRepository';
import { Analytics } from '@/services/AnalyticsService';
import { InterstitialAdService } from '@/services/InterstitialAdService';
import {
  noteProjectResumed,
  resetUsageAnalyticsForTests,
  shouldEmitProjectResumed,
} from '@/services/UsageAnalytics';

jest.mock('@/services/AnalyticsService', () => ({
  Analytics: {
    projectResumed: jest.fn(),
    interstitialRequested: jest.fn(),
    interstitialLoaded: jest.fn(),
    interstitialShown: jest.fn(),
    interstitialShowAttempted: jest.fn(),
    interstitialDismissed: jest.fn(),
    interstitialFailed: jest.fn(),
    interstitialImpression: jest.fn(),
    interstitialSkipped: jest.fn(),
    adInterstitialShown: jest.fn(),
    adInterstitialFailed: jest.fn(),
  },
}));

async function openTestDb(): Promise<SqlDatabase> {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();
  return createDatabaseFromClient(createSqlJsAdapter(raw));
}

async function waitForShowStart(): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    if (isInterstitialShowUnsafe()) return;
    await Promise.resolve();
  }
}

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

describe('R3.1.1 quick-start lock', () => {
  afterEach(() => {
    resetQuickStartLockForTests();
  });

  it('rejects a second synchronous start before navigation finishes', () => {
    expect(tryBeginQuickStart()).toBe(true);
    expect(isQuickStartInFlight()).toBe(true);
    expect(tryBeginQuickStart()).toBe(false);
  });

  it('keeps the lock until navigation completes', () => {
    expect(tryBeginQuickStart()).toBe(true);
    expect(tryBeginQuickStart()).toBe(false);
    finishQuickStartNavigation();
    expect(isQuickStartInFlight()).toBe(false);
    expect(tryBeginQuickStart()).toBe(true);
  });

  it('unlocks after a create/navigation error so the user can retry', () => {
    expect(tryBeginQuickStart()).toBe(true);
    failQuickStart();
    expect(isQuickStartInFlight()).toBe(false);
    expect(tryBeginQuickStart()).toBe(true);
  });
});

describe('R3.1.1 project_resumed', () => {
  beforeEach(() => {
    resetUsageAnalyticsForTests();
    jest.clearAllMocks();
  });

  it('emits one resume event independent of later counter or timer changes', () => {
    expect(
      shouldEmitProjectResumed({ hasProgress: true, alreadyEmitted: false })
    ).toBe(true);
    noteProjectResumed();
    expect(Analytics.projectResumed).toHaveBeenCalledTimes(1);

    expect(
      shouldEmitProjectResumed({ hasProgress: true, alreadyEmitted: true })
    ).toBe(false);
    expect(
      shouldEmitProjectResumed({ hasProgress: true, alreadyEmitted: true })
    ).toBe(false);
    expect(Analytics.projectResumed).toHaveBeenCalledTimes(1);
  });

  it('does not treat a first start without progress as a resume', () => {
    expect(
      shouldEmitProjectResumed({ hasProgress: false, alreadyEmitted: false })
    ).toBe(false);
  });
});

describe('R3.1.1 interstitial analytics and cooldown', () => {
  beforeEach(async () => {
    setInterstitialEnabledForTests(true);
    resetInterstitialStoreForTests();
    InterstitialAdService.__resetForTests();
    const db = await openTestDb();
    bindMonetizationSettings(new SettingsRepository(db));
    jest.clearAllMocks();
  });

  afterEach(() => {
    setInterstitialEnabledForTests(null);
    resetInterstitialStoreForTests();
    InterstitialAdService.__resetForTests();
    jest.useRealTimers();
  });

  it('separates show_attempted from the actual shown event', async () => {
    const ad = createAd();
    injectReadyInterstitialForTests(ad);
    const pending = presentReadyInterstitial({
      isOpportunityLive: () => true,
      trigger: 'statistics_leave',
    });
    await Promise.resolve();
    expect(Analytics.interstitialShowAttempted).toHaveBeenCalledTimes(1);
    expect(Analytics.interstitialShown).not.toHaveBeenCalled();
    ad.onAdShown?.();
    expect(Analytics.interstitialShown).toHaveBeenCalledTimes(1);
    ad.onAdShown?.();
    expect(Analytics.interstitialShown).toHaveBeenCalledTimes(1);
    ad.onAdDismissed?.();
    await pending;
  });

  it('does not emit duplicate shown/dismissed, including late recovery', async () => {
    jest.useFakeTimers();
    setInterstitialTimeoutsForTests({ terminalTimeoutMs: 20 });
    const ad = createAd();
    injectReadyInterstitialForTests(ad);
    const pending = presentReadyInterstitial({
      isOpportunityLive: () => true,
      trigger: 'statistics_leave',
    });
    await Promise.resolve();
    ad.onAdShown?.();
    jest.advanceTimersByTime(25);
    await pending;
    ad.onAdDismissed?.();
    ad.onAdDismissed?.();
    expect(Analytics.interstitialShown).toHaveBeenCalledTimes(1);
    expect(Analytics.interstitialDismissed).toHaveBeenCalledTimes(1);
  });

  it('persists cooldown at actual show so process death cannot skip it', async () => {
    InterstitialAdService.__devForceEligibilityState({
      sessionCount: 2,
      shownThisSession: 0,
      sdkReady: true,
      appActive: true,
    });
    const ad = createAd();
    injectReadyInterstitialForTests(ad);
    const pending = InterstitialAdService.tryShow('statistics_leave');
    await waitForShowStart();
    expect(await getLastInterstitialAt()).toBeNull();
    ad.onAdShown?.();
    expect(await getLastInterstitialAt()).not.toBeNull();
    ad.onAdDismissed?.();
    await pending;
  });

  it('does not persist cooldown when show fails', async () => {
    InterstitialAdService.__devForceEligibilityState({
      sessionCount: 2,
      shownThisSession: 0,
      sdkReady: true,
      appActive: true,
    });
    const ad = createAd({
      show: jest.fn(async () => {
        throw new Error('show failed');
      }),
    });
    injectReadyInterstitialForTests(ad);
    await InterstitialAdService.tryShow('statistics_leave');
    expect(await getLastInterstitialAt()).toBeNull();
  });

  it('persists cooldown when the terminal callback never arrives', async () => {
    jest.useFakeTimers();
    setInterstitialTimeoutsForTests({ terminalTimeoutMs: 20 });
    InterstitialAdService.__devForceEligibilityState({
      sessionCount: 2,
      shownThisSession: 0,
      sdkReady: true,
      appActive: true,
    });
    const ad = createAd();
    injectReadyInterstitialForTests(ad);
    const pending = InterstitialAdService.tryShow('statistics_leave');
    await waitForShowStart();
    jest.advanceTimersByTime(25);
    await pending;
    expect(await getLastInterstitialAt()).not.toBeNull();
  });
});

describe('R3.1.1 banner slot and keyboard pending size', () => {
  it('restarts a pending stickySize after keyboard hide without a failure retry', () => {
    const session = createBannerFocusSession();
    session.onFocus();
    expect(session.markLoadStarted()).toBe(true);
    expect(session.canStartLoad()).toBe(false);
    session.interruptPendingLoad();
    expect(session.hasFailed()).toBe(false);
    expect(session.canStartLoad()).toBe(true);
    expect(session.markLoadStarted()).toBe(true);
  });

  it('does not turn a completed or failed load into a keyboard reload loop', () => {
    const loaded = createBannerFocusSession();
    loaded.onFocus();
    loaded.markLoadStarted();
    loaded.markLoadSucceeded();
    loaded.interruptPendingLoad();
    expect(loaded.canStartLoad()).toBe(false);

    const failed = createBannerFocusSession();
    failed.onFocus();
    failed.markLoadStarted();
    failed.markLoadFailed();
    failed.interruptPendingLoad();
    expect(failed.canStartLoad()).toBe(false);
    expect(failed.hasFailed()).toBe(true);
  });

  it('keeps reserved knit/document geometry while loading, no-fill, or SDK is not ready', () => {
    expect(
      shouldKeepReservedBannerSlot({
        reserveSlot: true,
        failed: false,
        sdkReady: false,
        keyboardOpen: false,
      })
    ).toBe(true);
    expect(
      shouldKeepReservedBannerSlot({
        reserveSlot: true,
        failed: true,
        sdkReady: true,
        keyboardOpen: false,
      })
    ).toBe(true);
    expect(
      shouldKeepReservedBannerSlot({
        reserveSlot: true,
        failed: false,
        sdkReady: true,
        keyboardOpen: true,
      })
    ).toBe(true);
    expect(
      shouldKeepReservedBannerSlot({
        reserveSlot: false,
        failed: true,
        sdkReady: true,
        keyboardOpen: false,
      })
    ).toBe(false);
  });
});

describe('R3.1.1 privacy link and version', () => {
  it('exposes an in-app privacy link and the published ForestMusic policy URL', () => {
    expect(IN_APP_PRIVACY_HREF).toBe('/privacy');
    expect(hasPublishedPrivacyPolicyUrl()).toBe(true);
    expect(PUBLISHED_PRIVACY_POLICY_URL).toBe(
      'https://forest-music.ru/privacy/knitcounter/ru.html'
    );
    expect(PRIVACY_POLICY_MISMATCHES.length).toBeGreaterThan(0);
  });

  it('prepares 1.1.0 with versionCode after the published 1.0.0 / v1 build', () => {
    expect(APP_VERSION_NAME).toBe('1.1.0');
    expect(ANDROID_APPLICATION_ID).toBe('com.calculatorplatform.knitcounter');
    expect(PUBLISHED_VERSION_CODE).toBe(1);
    expect(RELEASE_VERSION_CODE).toBe(2);
  });

  it('keeps app.json native identity aligned for the next prebuild', () => {
    expect(appJson.expo.version).toBe(APP_VERSION_NAME);
    expect(appJson.expo.android.version).toBe(APP_VERSION_NAME);
    expect(appJson.expo.android.versionCode).toBe(RELEASE_VERSION_CODE);
    expect(appJson.expo.android.package).toBe(ANDROID_APPLICATION_ID);
    expect(RELEASE_VERSION_CODE).toBeGreaterThan(PUBLISHED_VERSION_CODE);
  });

  it('keeps backup format and schema compatible with the published 1.0.0 data', () => {
    expect(BACKUP_FORMAT_VERSION).toBe(1);
    expect(CURRENT_SCHEMA_VERSION).toBe(6);
    expect(SUPPORTED_SCHEMA_VERSION).toBe(CURRENT_SCHEMA_VERSION);
  });
});

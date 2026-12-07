/**
 * Boots analytics + ads once after the local database is ready.
 * Consent is restored first; optional SDKs initialize only when store gates
 * and regional policy allow serving.
 */

import {
  areStoreAdsEnabled,
  areStoreAnalyticsEnabled,
} from '@/config/active-store';
import { Analytics, initAnalytics } from '@/services/AnalyticsService';
import { InterstitialAdService } from '@/services/InterstitialAdService';
import {
  bindMonetizationSettings,
  incrementAppSessionCount,
} from '@/monetization/MonetizationSettings';
import { bindUsageAnalytics } from '@/services/UsageAnalytics';
import { bindActivationSettings } from '@/activation/settings';
import type { SettingsRepository } from '@/repositories/SettingsRepository';
import type { KnittingSessionRepository } from '@/repositories/KnittingSessionRepository';
import { KnittingActivityGate } from '@/monetization/KnittingActivityGate';
import {
  bootstrapConsent,
  getConsentSnapshot,
  subscribeConsent,
  type ConsentSnapshot,
} from '@/privacy/consent-controller';

let bootstrapped = false;
let consentSubscription: (() => void) | null = null;

/**
 * Start optional SDKs for a consent snapshot. Safe to call again after a
 * late first-run grant; never initializes when Play store gates are closed.
 */
export async function applyConsentToOptionalSdks(
  consent: ConsentSnapshot
): Promise<void> {
  if (areStoreAnalyticsEnabled() && consent.analyticsAllowed) {
    initAnalytics();
    Analytics.appOpen();
  }

  if (!areStoreAdsEnabled()) {
    return;
  }

  await InterstitialAdService.ensureInitialized({
    userConsent: consent.yandexUserConsent,
    mayInitialize: consent.adsAllowed,
  });
}

/** Idempotent session/analytics/ads startup for the current process. */
export async function bootstrapMonetization(
  settingsRepository: SettingsRepository,
  knittingSessionRepository: KnittingSessionRepository
): Promise<void> {
  if (bootstrapped) return;
  bootstrapped = true;

  bindMonetizationSettings(settingsRepository);
  bindUsageAnalytics(settingsRepository);
  bindActivationSettings(settingsRepository);
  KnittingActivityGate.bindPersistedTimerCheck(() =>
    knittingSessionRepository.hasAnyActiveSession()
  );

  // Consent before any optional SDK initialize / ad request.
  const consent = bootstrapConsent(settingsRepository);

  try {
    const sessions = await incrementAppSessionCount();
    if (areStoreAdsEnabled() && consent.adsAllowed) {
      await InterstitialAdService.bootstrap(sessions, {
        userConsent: consent.yandexUserConsent,
        mayInitialize: true,
      });
    } else if (areStoreAdsEnabled()) {
      // Store allows ads but first-run / policy still pending — no init yet.
      await InterstitialAdService.bootstrap(sessions, {
        userConsent: false,
        mayInitialize: false,
      });
    }

    if (areStoreAnalyticsEnabled() && consent.analyticsAllowed) {
      initAnalytics();
      Analytics.appOpen();
    }
  } catch {
    // Ads/analytics must never block app use
  }

  // Late grants from the consent modal must unlock SDK init without relaunch.
  if (!consentSubscription) {
    consentSubscription = subscribeConsent((next) => {
      void applyConsentToOptionalSdks(next);
    });
  }
}

/** Test helper — allows re-running bootstrap in Jest. */
export function __resetMonetizationBootstrapForTests(): void {
  if (process.env.NODE_ENV !== 'test') {
    return;
  }
  bootstrapped = false;
  if (consentSubscription) {
    consentSubscription();
    consentSubscription = null;
  }
  void getConsentSnapshot();
}

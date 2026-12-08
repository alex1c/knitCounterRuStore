/**
 * Boots analytics + ads once after the local database is ready.
 * Consent is restored first; optional SDKs initialize only when store gates
 * and regional policy allow serving.
 */

import {
  areStoreAdsEnabled,
} from '@/config/active-store';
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
  applySdkPrivacySignals,
  bootstrapConsent,
  getConsentSnapshot,
  subscribeConsent,
  type ConsentSnapshot,
} from '@/privacy/consent-controller';

let bootstrapped = false;
let consentSubscription: (() => void) | null = null;

/**
 * Re-apply privacy signals and unlock ads init after a late consent grant.
 * Analytics app_open is deduped inside AnalyticsService.
 */
export async function applyConsentToOptionalSdks(
  consent: ConsentSnapshot
): Promise<void> {
  applySdkPrivacySignals(consent);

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
  // bootstrapConsent already applies Yandex + AppMetrica privacy signals.
  const consent = bootstrapConsent(settingsRepository);

  try {
    const sessions = await incrementAppSessionCount();
    if (areStoreAdsEnabled() && consent.adsAllowed) {
      await InterstitialAdService.bootstrap(sessions, {
        userConsent: consent.yandexUserConsent,
        mayInitialize: true,
      });
    } else if (areStoreAdsEnabled()) {
      await InterstitialAdService.bootstrap(sessions, {
        userConsent: false,
        mayInitialize: false,
      });
    }
  } catch {
    // Ads/analytics must never block app use
  }

  // Late grants from the consent modal must unlock SDK init without relaunch.
  // Skip the immediate subscribe replay to avoid a redundant ads ensure race;
  // bootstrap already applied the current snapshot.
  if (!consentSubscription) {
    let skipFirst = true;
    consentSubscription = subscribeConsent((next) => {
      if (skipFirst) {
        skipFirst = false;
        return;
      }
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

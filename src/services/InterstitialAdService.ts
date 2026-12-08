/**
 * Central interstitial policy + natural-leave presentation.
 *
 * Policy (Phase R1):
 * - first cold launch never shows interstitial
 * - min 2 app sessions
 * - max 2 interstitials per app session
 * - 90 second cooldown
 * - calculator: after 3rd successful calculation, only on leaving the calculator
 * - blocked while knitting, import, backup, or restore is active
 * - no startup interstitial; user navigation never waits on network load
 */

import { areStoreAdsEnabled } from '@/config/active-store';
import { KnittingActivityGate } from '@/monetization/KnittingActivityGate';
import {
  INTERSTITIAL_POLICY,
  isInterstitialEnabled,
} from '@/monetization/config';
import {
  evaluateInterstitialEligibility,
  type InterstitialTrigger,
} from '@/monetization/interstitialPolicy';
import {
  getAppSessionCount,
  getLastInterstitialAt,
  setLastInterstitialAt,
} from '@/monetization/MonetizationSettings';
import {
  initializeYandexAds,
  type InitializeYandexAdsOptions,
} from '@/monetization/ads/yandexAdsNative';
import {
  bindInterstitialCooldownPersist,
  isInterstitialReady,
  isInterstitialShowUnsafe,
  preloadInterstitialAd,
  presentReadyInterstitial,
  setInterstitialAppActive,
  setInterstitialRuntimeReady,
} from '@/monetization/ads/interstitialReadyStore';
import { Analytics } from '@/services/AnalyticsService';

type LegacyTrigger = InterstitialTrigger | 'calculator' | 'statistics_leave' | 'project_milestone';

let sdkReady = false;
let shownThisSession = 0;
let successfulCalculations = 0;
let calculatorOpportunityPending = false;
let milestoneOpportunityPending = false;
let sessionCountCached = 0;
let appActive = true;

async function persistCooldownIfNeeded(): Promise<void> {
  try {
    await setLastInterstitialAt(new Date().toISOString());
  } catch {
    // Settings may be unbound in unit tests
  }
}

async function readEligibilityInput(trigger: InterstitialTrigger) {
  let last: number | null = null;
  try {
    last = await getLastInterstitialAt();
  } catch {
    last = null;
  }
  const sessions =
    sessionCountCached > 0 ? sessionCountCached : await getAppSessionCount().catch(() => 0);
  return {
    trigger,
    sessionCount: sessions,
    shownThisSession,
    lastInterstitialAt: last,
    sdkReady,
    showInProgress: isInterstitialShowUnsafe(),
    appActive,
    protectedFlow: KnittingActivityGate.isBlocked(),
    adReady: isInterstitialReady(),
  };
}

export const InterstitialAdService = {
  /**
   * Call after DB + consent bootstrap — initializes Yandex Ads only when the
   * store gate and consent policy allow serving. Never requests ads before
   * honest setUserConsent / setLocationConsent(false).
   */
  async bootstrap(
    sessionCount: number,
    adsOptions?: InitializeYandexAdsOptions
  ): Promise<void> {
    sessionCountCached = sessionCount;
    bindInterstitialCooldownPersist(() => {
      void persistCooldownIfNeeded();
    });
    if (!areStoreAdsEnabled()) {
      sdkReady = false;
      setInterstitialRuntimeReady(false);
      return;
    }
    if (adsOptions?.mayInitialize === false) {
      sdkReady = false;
      setInterstitialRuntimeReady(false);
      return;
    }
    const ready = await initializeYandexAds({
      userConsent: adsOptions?.userConsent ?? false,
      mayInitialize: adsOptions?.mayInitialize,
    });
    sdkReady = ready;
    setInterstitialRuntimeReady(ready);
    if (!ready) return;
    // Banners still need SDK init. Skip interstitial preload while mitigated.
    if (!isInterstitialEnabled()) return;
    setTimeout(() => {
      preloadInterstitialAd();
    }, 2500);
  },

  /**
   * Re-attempt SDK init after a late consent grant (first-run modal).
   * No-op when the store gate is closed or the SDK is already ready.
   */
  async ensureInitialized(
    adsOptions: InitializeYandexAdsOptions
  ): Promise<boolean> {
    if (!areStoreAdsEnabled() || adsOptions.mayInitialize === false) {
      sdkReady = false;
      setInterstitialRuntimeReady(false);
      return false;
    }
    if (sdkReady) {
      return true;
    }
    const ready = await initializeYandexAds(adsOptions);
    sdkReady = ready;
    setInterstitialRuntimeReady(ready);
    return ready;
  },

  isSdkReady(): boolean {
    return sdkReady;
  },

  getSuccessfulCalculationCount(): number {
    return successfulCalculations;
  },

  setAppActive(active: boolean): void {
    appActive = active;
    setInterstitialAppActive(active);
  },

  /**
   * Records a successful calculation.
   * Presentation is deferred to calculator_leave — never interrupts input.
   */
  async onSuccessfulCalculation(): Promise<void> {
    successfulCalculations += 1;
    if (successfulCalculations >= INTERSTITIAL_POLICY.calculatorTriggerCount) {
      calculatorOpportunityPending = true;
    }
  },

  /** Natural leave from a calculator screen. */
  async onCalculatorLeave(): Promise<void> {
    if (!calculatorOpportunityPending) return;
    calculatorOpportunityPending = false;
    await InterstitialAdService.tryShow('calculator_leave');
  },

  /** Natural leave from statistics. */
  async onStatisticsLeave(): Promise<void> {
    await InterstitialAdService.tryShow('statistics_leave');
  },

  /** Marks a create/complete milestone; presentation waits for a later leave. */
  markProjectMilestone(): void {
    milestoneOpportunityPending = true;
  },

  /** Legacy hook kept for ProjectService — does not show immediately. */
  async onProjectMilestone(): Promise<void> {
    InterstitialAdService.markProjectMilestone();
  },

  /** Natural leave after a project create/complete milestone. */
  async onProjectMilestoneLeave(): Promise<void> {
    if (!milestoneOpportunityPending) return;
    milestoneOpportunityPending = false;
    await InterstitialAdService.tryShow('project_milestone_leave');
  },

  /** Natural leave from the knitting screen after the user finished interacting. */
  async onKnitLeave(): Promise<void> {
    await InterstitialAdService.tryShow('knit_leave');
  },

  /** Natural leave from project details back to the list. */
  async onProjectLeave(): Promise<void> {
    await InterstitialAdService.tryShow('project_leave');
  },

  /** Natural leave from the pattern / document viewer. */
  async onDocumentLeave(): Promise<void> {
    await InterstitialAdService.tryShow('document_leave');
  },

  async tryShow(reason: LegacyTrigger): Promise<boolean> {
    // Disabled interstitial (QA-FS-01) or a store ads-off flavor must never present.
    if (!areStoreAdsEnabled() || !isInterstitialEnabled()) {
      return false;
    }
    bindInterstitialCooldownPersist(() => {
      void persistCooldownIfNeeded();
    });
    const trigger: InterstitialTrigger | string =
      reason === 'calculator'
        ? 'calculator_leave'
        : reason === 'project_milestone'
          ? 'project_milestone_leave'
          : reason;

    if (isInterstitialShowUnsafe()) {
      Analytics.interstitialSkipped({
        trigger,
        reason: 'SHOW_IN_PROGRESS',
      });
      return false;
    }

    const decision = evaluateInterstitialEligibility(
      await readEligibilityInput(trigger as InterstitialTrigger)
    );
    if (!decision.allowed) {
      Analytics.interstitialSkipped({
        trigger,
        reason: decision.reason,
      });
      if (decision.reason === 'AD_NOT_READY') {
        preloadInterstitialAd();
      }
      return false;
    }

    const present = await presentReadyInterstitial({
      trigger,
      isOpportunityLive: () => appActive && !KnittingActivityGate.isBlocked(),
      finalEligibility: () => {
        const live = evaluateInterstitialEligibility({
          trigger: trigger as InterstitialTrigger,
          sessionCount: sessionCountCached,
          shownThisSession,
          lastInterstitialAt: null,
          sdkReady,
          showInProgress: false,
          appActive,
          protectedFlow: KnittingActivityGate.isBlocked(),
          adReady: true,
        });
        if (!live.allowed && live.reason !== 'AD_NOT_READY') {
          return { allowed: false, reason: live.reason };
        }
        if (!appActive || KnittingActivityGate.isBlocked()) {
          return { allowed: false, reason: 'PROTECTED_FLOW' };
        }
        return { allowed: true };
      },
    });

    if (present.kind === 'completed' || present.kind === 'fullscreen_unknown') {
      shownThisSession += 1;
      await persistCooldownIfNeeded();
      return present.kind === 'completed';
    }
    return false;
  },

  async isEligible(): Promise<boolean> {
    if (!isInterstitialEnabled()) return false;
    try {
      const decision = evaluateInterstitialEligibility(
        await readEligibilityInput('statistics_leave')
      );
      return decision.allowed;
    } catch {
      return false;
    }
  },

  async preload(): Promise<void> {
    if (!isInterstitialEnabled()) return;
    preloadInterstitialAd();
  },

  /** Dev/test helper — does not weaken release eligibility checks. */
  __devForceEligibilityState(partial: {
    sessionCount?: number;
    shownThisSession?: number | boolean;
    successfulCalculations?: number;
    calculatorTriggerConsumed?: boolean;
    sdkReady?: boolean;
    appActive?: boolean;
  }): void {
    if (!__DEV__ && process.env.NODE_ENV !== 'test') return;
    if (partial.sessionCount != null) sessionCountCached = partial.sessionCount;
    if (typeof partial.shownThisSession === 'number') {
      shownThisSession = partial.shownThisSession;
    } else if (partial.shownThisSession === true) {
      shownThisSession = INTERSTITIAL_POLICY.maxPerSession;
    } else if (partial.shownThisSession === false) {
      shownThisSession = 0;
    }
    if (partial.successfulCalculations != null) {
      successfulCalculations = partial.successfulCalculations;
    }
    if (partial.calculatorTriggerConsumed != null) {
      calculatorOpportunityPending = !partial.calculatorTriggerConsumed;
    }
    if (partial.sdkReady != null) {
      sdkReady = partial.sdkReady;
      setInterstitialRuntimeReady(partial.sdkReady);
    }
    if (partial.appActive != null) {
      appActive = partial.appActive;
    }
  },

  __resetForTests(): void {
    sdkReady = false;
    shownThisSession = 0;
    successfulCalculations = 0;
    calculatorOpportunityPending = false;
    milestoneOpportunityPending = false;
    sessionCountCached = 0;
    appActive = true;
  },
};

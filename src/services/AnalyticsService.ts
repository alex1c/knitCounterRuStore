/**
 * Privacy-safe AppMetrica wrapper.
 *
 * Never send project names, notes, diary text, yarn brands, filenames,
 * calculator numbers, URIs, or raw exception messages.
 */

import AppMetrica from '@appmetrica/react-native-analytics';
import { Platform } from 'react-native';

import { areStoreAnalyticsEnabled } from '@/config/active-store';
import {
  APPMETRICA_API_KEY,
  getAppVersion,
} from '@/monetization/config';

type SafeAttrs = Record<string, string | number | boolean | undefined>;

function compactAttrs(attributes?: SafeAttrs): Record<string, string | number | boolean> | undefined {
  if (!attributes) return undefined;
  const next: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined) {
      next[key] = value;
    }
  }
  return next;
}

let activated = false;
/**
 * Runtime transmission latch driven by first-party analytics purpose.
 * Deny/withdraw calls AppMetrica.setDataSendingEnabled(false) so buffered
 * reports are not uploaded. Grant re-enables sending. This does not claim
 * deletion of vendor-side identifiers already stored by AppMetrica.
 */
let transmissionEnabled = false;
/** Dedupes app_open within one JS process (bootstrap + consent subscribe). */
let appOpenSentThisProcess = false;

/**
 * Store gate + explicit transmission latch.
 * Google Play / QA stay no-op via areStoreAnalyticsEnabled().
 */
function isNativeAnalyticsEnabled(): boolean {
  return areStoreAnalyticsEnabled() && transmissionEnabled;
}

/** Test-only reset so QA / Play gate cases cannot inherit a previous activate. */
export function resetAnalyticsForTests(): void {
  if (process.env.NODE_ENV !== 'test') {
    return;
  }
  activated = false;
  transmissionEnabled = false;
  appOpenSentThisProcess = false;
}

/**
 * Applies analytics purpose to the native AppMetrica SDK.
 * - grant: activate (once) + setDataSendingEnabled(true) + resumeSession
 * - deny/withdraw: setDataSendingEnabled(false) + pauseSession when activated
 *
 * Official RN API: setDataSendingEnabled stops statistics sending including
 * reports already queued locally. It does not wipe the AppMetrica device
 * identifier; uninstall / vendor deletion remain the wipe path.
 */
export function setAnalyticsTransmissionEnabled(enabled: boolean): void {
  const allowed = enabled && areStoreAnalyticsEnabled();
  try {
    if (allowed) {
      if (!activated) {
        AppMetrica.activate({
          apiKey: APPMETRICA_API_KEY,
          sessionTimeout: 120,
          logs: __DEV__,
          // statisticsSending mirrors the transmission latch at activate time.
          statisticsSending: true,
        });
        activated = true;
      }
      AppMetrica.setDataSendingEnabled(true);
      AppMetrica.resumeSession();
      transmissionEnabled = true;
      return;
    }

    transmissionEnabled = false;
    if (activated) {
      AppMetrica.setDataSendingEnabled(false);
      AppMetrica.pauseSession();
    }
  } catch {
    transmissionEnabled = false;
  }
}

/**
 * Initializes AppMetrica once when transmission is already allowed.
 * Prefer setAnalyticsTransmissionEnabled from the consent controller.
 */
export function initAnalytics(): void {
  if (!areStoreAnalyticsEnabled() || !transmissionEnabled) {
    return;
  }
  setAnalyticsTransmissionEnabled(true);
}

/** True when native sending is currently allowed (tests / diagnostics). */
export function isAnalyticsTransmissionEnabledForTests(): boolean {
  return transmissionEnabled;
}

function report(eventName: string, attributes?: SafeAttrs): void {
  try {
    if (!isNativeAnalyticsEnabled()) {
      return;
    }
    if (!activated) {
      setAnalyticsTransmissionEnabled(true);
    }
    if (!activated || !transmissionEnabled) {
      return;
    }
    AppMetrica.reportEvent(eventName, compactAttrs(attributes));
  } catch {
    // swallow
  }
}

export const Analytics = {
  /**
   * Reports app_open at most once per JS process to avoid bootstrap +
   * consent-subscribe duplication.
   */
  appOpen(): void {
    if (appOpenSentThisProcess) {
      return;
    }
    if (!isNativeAnalyticsEnabled()) {
      return;
    }
    report('app_open', {
      app_version: getAppVersion(),
      platform: Platform.OS,
    });
    if (isNativeAnalyticsEnabled()) {
      appOpenSentThisProcess = true;
    }
  },

  projectCreated(): void {
    report('project_created');
  },

  projectDeleted(): void {
    report('project_deleted');
  },

  projectCompleted(): void {
    report('project_completed');
  },

  knittingSessionStarted(): void {
    report('knitting_session_started');
  },

  knittingSessionFinished(params: {
    durationSeconds: number;
    rowsDelta: number | null;
    usedRules: boolean;
  }): void {
    report('knitting_session_finished', {
      duration_bucket: durationBucket(params.durationSeconds),
      ...(params.rowsDelta != null
        ? { rows_bucket: rowsBucket(params.rowsDelta) }
        : {}),
      used_rules: params.usedRules,
    });
  },

  rowRuleCreated(ruleType: string): void {
    report('row_rule_created', { rule_type: ruleType });
  },

  yarnCreated(): void {
    report('yarn_created');
  },

  yarnAttachedToProject(): void {
    report('yarn_attached_to_project');
  },

  yarnUsageRecorded(): void {
    report('yarn_usage_recorded');
  },

  calculatorOpened(calculatorType: string): void {
    report('calculator_opened', { calculator_type: calculatorType });
  },

  calculatorCalculated(calculatorType: string): void {
    report('calculator_calculated', { calculator_type: calculatorType });
  },

  documentImported(documentType: 'pdf' | 'image' | 'other'): void {
    report('document_imported', {
      document_type: documentType === 'other' ? 'image' : documentType,
    });
  },

  documentOpened(documentType: 'pdf' | 'image' | 'other'): void {
    const type = documentType === 'pdf' ? 'pdf' : 'image';
    report('document_opened', { document_type: type });
  },

  diaryEntryCreated(entryType: string): void {
    report('diary_entry_created', { entry_type: entryType });
  },

  backupCreated(): void {
    report('backup_created');
  },

  restoreStarted(): void {
    report('restore_started');
  },

  restoreSucceeded(): void {
    report('restore_succeeded');
  },

  restoreFailed(
    category: 'invalid_backup' | 'unsupported_version' | 'file_error' | 'database_error' | 'unknown'
  ): void {
    report('restore_failed', { category });
  },

  /** First real counter mutation on this install. */
  counterFirstUsed(): void {
    report('counter_first_used');
  },

  /** First real counter mutation in the current app session. */
  counterUsed(): void {
    report('counter_used');
  },

  /** User re-opened knitting for an existing project. */
  projectResumed(): void {
    report('project_resumed');
  },

  /** User completed the in-app guide visit (index + section). */
  onboardingCompleted(): void {
    report('onboarding_completed');
  },

  adInterstitialShown(): void {
    report('ad_interstitial_shown');
  },

  adInterstitialFailed(): void {
    report('ad_interstitial_failed');
  },

  interstitialRequested(attrs: SafeAttrs = {}): void {
    report('interstitial_requested', attrs);
  },

  interstitialLoaded(attrs: SafeAttrs = {}): void {
    report('interstitial_loaded', attrs);
  },

  /** Native present was requested. This is not an impression. */
  interstitialShowAttempted(attrs: SafeAttrs = {}): void {
    report('interstitial_show_attempted', attrs);
  },

  /** Native onAdShown — the creative was actually presented. */
  interstitialShown(attrs: SafeAttrs = {}): void {
    report('interstitial_shown', attrs);
  },

  interstitialImpression(attrs: SafeAttrs = {}): void {
    report('interstitial_impression', attrs);
  },

  interstitialDismissed(attrs: SafeAttrs = {}): void {
    report('interstitial_dismissed', attrs);
  },

  interstitialFailed(attrs: SafeAttrs = {}): void {
    report('interstitial_failed', attrs);
  },

  interstitialSkipped(attrs: SafeAttrs = {}): void {
    report('interstitial_skipped', attrs);
  },

  bannerRequested(attrs: SafeAttrs = {}): void {
    report('banner_requested', attrs);
  },

  bannerLoaded(attrs: SafeAttrs = {}): void {
    report('banner_loaded', attrs);
  },

  bannerLoadFailed(attrs: SafeAttrs = {}): void {
    report('banner_load_failed', attrs);
  },

  bannerImpression(attrs: SafeAttrs = {}): void {
    report('banner_impression', attrs);
  },

  bannerRetry(attrs: SafeAttrs = {}): void {
    report('banner_retry', attrs);
  },
};

function durationBucket(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 10) return 'under_10m';
  if (minutes < 30) return '10_30m';
  if (minutes < 60) return '30_60m';
  return '60m_plus';
}

function rowsBucket(rows: number): string {
  const n = Math.abs(rows);
  if (n <= 10) return '1_10';
  if (n <= 30) return '11_30';
  if (n <= 100) return '31_100';
  return '100_plus';
}

/** Exported for unit tests. */
export const __testBuckets = { durationBucket, rowsBucket };

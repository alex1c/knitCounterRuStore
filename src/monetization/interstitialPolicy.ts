/**
 * Pure interstitial eligibility for Вязальня Phase R1.
 * First launch is protected; later natural transitions use 90s / cap 2.
 */

import { INTERSTITIAL_POLICY } from '@/monetization/config';

export type InterstitialTrigger =
  | 'calculator_leave'
  | 'statistics_leave'
  | 'project_milestone_leave'
  | 'project_leave'
  | 'document_leave'
  | 'knit_leave';

export type InterstitialSkipReason =
  | 'UNSUPPORTED_TRIGGER'
  | 'SDK_NOT_READY'
  | 'SHOW_IN_PROGRESS'
  | 'FIRST_LAUNCH_SESSION'
  | 'MIN_SESSIONS'
  | 'SESSION_CAP'
  | 'COOLDOWN'
  | 'PROTECTED_FLOW'
  | 'APP_BACKGROUND'
  | 'AD_NOT_READY';

export type InterstitialDecision =
  | { allowed: true }
  | { allowed: false; reason: InterstitialSkipReason };

const PRIMARY_TRIGGERS: ReadonlySet<InterstitialTrigger> = new Set([
  'calculator_leave',
  'statistics_leave',
  'project_milestone_leave',
  'project_leave',
  'document_leave',
  'knit_leave',
]);

export type InterstitialPolicyInput = {
  trigger: InterstitialTrigger | string;
  sessionCount: number;
  shownThisSession: number;
  lastInterstitialAt: number | null;
  now?: number;
  sdkReady: boolean;
  showInProgress: boolean;
  appActive: boolean;
  protectedFlow: boolean;
  adReady: boolean;
};

/** Decide whether a ready interstitial may be presented for a natural leave. */
export function evaluateInterstitialEligibility(
  input: InterstitialPolicyInput
): InterstitialDecision {
  if (!PRIMARY_TRIGGERS.has(input.trigger as InterstitialTrigger)) {
    return { allowed: false, reason: 'UNSUPPORTED_TRIGGER' };
  }
  if (!input.sdkReady) {
    return { allowed: false, reason: 'SDK_NOT_READY' };
  }
  if (input.showInProgress) {
    return { allowed: false, reason: 'SHOW_IN_PROGRESS' };
  }
  if (input.sessionCount <= 1) {
    return { allowed: false, reason: 'FIRST_LAUNCH_SESSION' };
  }
  if (input.sessionCount < INTERSTITIAL_POLICY.minAppSessions) {
    return { allowed: false, reason: 'MIN_SESSIONS' };
  }
  if (input.shownThisSession >= INTERSTITIAL_POLICY.maxPerSession) {
    return { allowed: false, reason: 'SESSION_CAP' };
  }
  const now = input.now ?? Date.now();
  if (
    input.lastInterstitialAt != null &&
    now - input.lastInterstitialAt < INTERSTITIAL_POLICY.cooldownMs
  ) {
    return { allowed: false, reason: 'COOLDOWN' };
  }
  if (!input.appActive) {
    return { allowed: false, reason: 'APP_BACKGROUND' };
  }
  if (input.protectedFlow) {
    return { allowed: false, reason: 'PROTECTED_FLOW' };
  }
  if (!input.adReady) {
    return { allowed: false, reason: 'AD_NOT_READY' };
  }
  return { allowed: true };
}

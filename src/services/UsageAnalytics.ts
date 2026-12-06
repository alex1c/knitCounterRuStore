/**
 * Once-per-install / once-per-session usage events.
 * Never sends project names, counter values, or other user content.
 */

import type { SettingsRepository } from '@/repositories/SettingsRepository';
import { Analytics } from '@/services/AnalyticsService';

const KEY_COUNTER_FIRST_USED = 'analytics.counter_first_used';
const KEY_ONBOARDING_COMPLETED = 'analytics.onboarding_completed';

let settings: SettingsRepository | null = null;
let counterUsedThisSession = false;
let guideOpened = false;
let guideSectionOpened = false;

/** Bind settings after the local database is ready. */
export function bindUsageAnalytics(repo: SettingsRepository): void {
  settings = repo;
}

function readFlag(key: string): boolean {
  try {
    return settings?.getSetting(key)?.value === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string): void {
  try {
    settings?.setSetting(key, '1');
  } catch {
    // Analytics persistence must never block the UI
  }
}

/**
 * Records a real counter mutation.
 * counter_first_used fires once per install; counter_used once per app session.
 */
export function noteCounterUsed(): void {
  if (!readFlag(KEY_COUNTER_FIRST_USED)) {
    writeFlag(KEY_COUNTER_FIRST_USED);
    Analytics.counterFirstUsed();
  }
  if (!counterUsedThisSession) {
    counterUsedThisSession = true;
    Analytics.counterUsed();
  }
}

/**
 * True when knitting is opened for a project that already has progress
 * and this visit has not emitted project_resumed yet.
 * Counter and timer mutations after open must not emit again.
 */
export function shouldEmitProjectResumed(input: {
  hasProgress: boolean;
  alreadyEmitted: boolean;
}): boolean {
  return input.hasProgress && !input.alreadyEmitted;
}

/** Opening an existing knitting session / continue-knitting path. */
export function noteProjectResumed(): void {
  Analytics.projectResumed();
}

/** True after the first real counter mutation on this install. */
export function hasCounterBeenUsed(): boolean {
  return readFlag(KEY_COUNTER_FIRST_USED);
}

/** Marks that the user opened the in-app guide index. */
export function noteGuideOpened(): void {
  guideOpened = true;
  maybeCompleteOnboarding();
}

/** Marks that the user opened at least one guide section. */
export function noteGuideSectionOpened(): void {
  guideOpened = true;
  guideSectionOpened = true;
  maybeCompleteOnboarding();
}

function maybeCompleteOnboarding(): void {
  if (!guideOpened || !guideSectionOpened) return;
  if (readFlag(KEY_ONBOARDING_COMPLETED)) return;
  writeFlag(KEY_ONBOARDING_COMPLETED);
  Analytics.onboardingCompleted();
}

/** Test helper — reset in-memory session flags. */
export function resetUsageAnalyticsForTests(): void {
  settings = null;
  counterUsedThisSession = false;
  guideOpened = false;
  guideSectionOpened = false;
}

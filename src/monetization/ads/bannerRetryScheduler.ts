/**
 * Bounded banner auto-retry after onAdFailedToLoad.
 *
 * Schedule: 30s → 60s → 120s after each failure (max 3 retries).
 * Lifetime budget is per placement within the current JS runtime.
 * Successful load resets the budget. Blur/focus must not reset attempts.
 * Background pauses the running timer and resumes remaining delay later.
 */

import {
  BANNER_MAX_AUTO_RETRIES,
  BANNER_RETRY_DELAYS_MS,
} from '@/monetization/config';

export type BannerRetryScheduleResult =
  | { kind: 'scheduled'; attempt: number; delayMs: number }
  | { kind: 'exhausted' }
  | { kind: 'cancelled' }
  | { kind: 'paused' };

export type BannerRetryScheduler = {
  scheduleAfterFailure: (
    onFire: (attempt: number) => void
  ) => BannerRetryScheduleResult;
  cancel: () => void;
  pause: () => void;
  resume: (onFire?: (attempt: number) => void) => BannerRetryScheduleResult | null;
  resetAttempts: () => void;
  hasFailure: () => boolean;
  getAttemptCount: () => number;
  hasPending: () => boolean;
  isExhausted: () => boolean;
  dispose: () => void;
};

type Pending = {
  attempt: number;
  delayMs: number;
  remainingMs: number;
  startedAt: number;
  onFire: (attempt: number) => void;
};

export function createBannerRetryScheduler(
  delaysMs: readonly number[] = BANNER_RETRY_DELAYS_MS
): BannerRetryScheduler {
  let attemptCount = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  let pending: Pending | null = null;
  let paused = false;
  let failureEpisode = false;

  const clearTimer = () => {
    if (timer != null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const armTimer = (entry: Pending) => {
    clearTimer();
    pending = {
      ...entry,
      startedAt: Date.now(),
      remainingMs: entry.remainingMs,
    };
    paused = false;
    timer = setTimeout(() => {
      timer = null;
      const fired = pending;
      pending = null;
      if (disposed || !fired) {
        return;
      }
      fired.onFire(fired.attempt);
    }, entry.remainingMs);
  };

  return {
    scheduleAfterFailure(onFire) {
      failureEpisode = true;
      if (disposed) {
        return { kind: 'cancelled' };
      }
      clearTimer();
      pending = null;
      paused = false;
      if (
        attemptCount >= delaysMs.length ||
        attemptCount >= BANNER_MAX_AUTO_RETRIES
      ) {
        return { kind: 'exhausted' };
      }
      const delayMs = delaysMs[attemptCount] ?? delaysMs[delaysMs.length - 1];
      const attempt = attemptCount + 1;
      attemptCount = attempt;
      armTimer({
        attempt,
        delayMs,
        remainingMs: delayMs,
        startedAt: Date.now(),
        onFire,
      });
      return { kind: 'scheduled', attempt, delayMs };
    },

    cancel() {
      clearTimer();
      pending = null;
      paused = false;
    },

    pause() {
      if (disposed || paused || pending == null) {
        return;
      }
      if (timer != null) {
        const elapsed = Date.now() - pending.startedAt;
        pending.remainingMs = Math.max(0, pending.remainingMs - elapsed);
      }
      clearTimer();
      paused = true;
    },

    resume(onFire) {
      if (pending && onFire) pending.onFire = onFire;
      if (disposed || !paused || pending == null) {
        return null;
      }
      paused = false;
      armTimer(pending);
      return {
        kind: 'scheduled',
        attempt: pending.attempt,
        delayMs: pending.remainingMs,
      };
    },

    resetAttempts() {
      clearTimer();
      pending = null;
      paused = false;
      attemptCount = 0;
      failureEpisode = false;
    },

    hasFailure: () => failureEpisode,
    getAttemptCount: () => attemptCount,
    hasPending: () => timer != null || (paused && pending != null),
    isExhausted: () =>
      attemptCount >= delaysMs.length ||
      attemptCount >= BANNER_MAX_AUTO_RETRIES,

    dispose() {
      disposed = true;
      clearTimer();
      pending = null;
      paused = false;
    },
  };
}

const placementRetries = new Map<string, BannerRetryScheduler>();

/** Process-lifetime retry budget for one banner placement. */
export function getBannerPlacementRetryScheduler(
  placement: string
): BannerRetryScheduler {
  let scheduler = placementRetries.get(placement);
  if (!scheduler) {
    scheduler = createBannerRetryScheduler();
    placementRetries.set(placement, scheduler);
  }
  return scheduler;
}

export function resetBannerPlacementRetriesForTests(): void {
  for (const scheduler of placementRetries.values()) scheduler.dispose();
  placementRetries.clear();
}

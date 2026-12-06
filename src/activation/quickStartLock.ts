/**
 * Synchronous in-flight lock for one-tap project creation.
 * Prevents a second tap from creating another project before navigation finishes.
 */

let inFlight = false;

/** True while a quick-start create/navigation is underway. */
export function isQuickStartInFlight(): boolean {
  return inFlight;
}

/**
 * Acquire the lock. Returns false when a start is already in progress.
 * Must be called synchronously from the button handler.
 */
export function tryBeginQuickStart(): boolean {
  if (inFlight) {
    return false;
  }
  inFlight = true;
  return true;
}

/**
 * Release the lock after the start screen is actually left.
 * Call this from focus cleanup, not immediately after router.push.
 */
export function finishQuickStartNavigation(): void {
  inFlight = false;
}

/** Release the lock after a create or navigation error so the user can retry. */
export function failQuickStart(): void {
  inFlight = false;
}

/** Test helper. */
export function resetQuickStartLockForTests(): void {
  inFlight = false;
}

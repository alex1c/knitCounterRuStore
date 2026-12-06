/**
 * Focus-session policy for sticky banner loads.
 *
 * - Blur unmounts native BannerView → next focus must reload when allowed.
 * - Failure does not get a free blur→focus retry (retry budget owns that).
 * - Timed retries go through prepareTimedRetry only.
 */

export type BannerFocusPlan = {
  shouldStartLoad: boolean;
  requestKey: number;
  retriedAfterBlur: boolean;
};

export type BannerFocusSession = {
  onFocus: () => BannerFocusPlan;
  onBlur: () => void;
  markNativeReleased: () => void;
  markLoadStarted: () => boolean;
  markLoadSucceeded: () => void;
  markLoadFailed: () => void;
  /**
   * Keyboard hid a still-pending size/load. Allow one restart without
   * marking failure or spending the retry budget.
   */
  interruptPendingLoad: () => void;
  prepareTimedRetry: () => BannerFocusPlan | null;
  dispose: () => void;
  canStartLoad: () => boolean;
  getRequestKey: () => number;
  getLoadStartCount: () => number;
  isDisposed: () => boolean;
  isFocused: () => boolean;
  hasFailed: () => boolean;
};

export function createBannerFocusSession(
  previousFailure = false
): BannerFocusSession {
  let focused = false;
  let failed = previousFailure;
  let disposed = false;
  let requestKey = 0;
  let loadStartCount = 0;
  let loadStartedThisFocus = false;
  let needsLoad = true;

  return {
    onFocus(): BannerFocusPlan {
      if (disposed) {
        return {
          shouldStartLoad: false,
          requestKey,
          retriedAfterBlur: false,
        };
      }

      if (focused) {
        return {
          shouldStartLoad: false,
          requestKey,
          retriedAfterBlur: false,
        };
      }

      focused = true;

      if (failed) {
        return {
          shouldStartLoad: false,
          requestKey,
          retriedAfterBlur: false,
        };
      }

      const shouldStartLoad = needsLoad && !loadStartedThisFocus;
      return {
        shouldStartLoad,
        requestKey,
        retriedAfterBlur: false,
      };
    },

    onBlur(): void {
      if (disposed) {
        return;
      }
      focused = false;
      loadStartedThisFocus = false;
    },

    markNativeReleased(): void {
      if (disposed) {
        return;
      }
      if (!failed) {
        needsLoad = true;
      }
    },

    markLoadStarted(): boolean {
      if (
        disposed ||
        !focused ||
        failed ||
        loadStartedThisFocus ||
        !needsLoad
      ) {
        return false;
      }
      loadStartedThisFocus = true;
      loadStartCount += 1;
      return true;
    },

    markLoadSucceeded(): void {
      if (disposed) {
        return;
      }
      failed = false;
      needsLoad = false;
    },

    markLoadFailed(): void {
      if (disposed) {
        return;
      }
      failed = true;
      needsLoad = false;
    },

    interruptPendingLoad(): void {
      if (disposed || failed || !needsLoad) {
        return;
      }
      // Pending size never completed. Do not treat keyboard hide as a load failure.
      loadStartedThisFocus = false;
    },

    prepareTimedRetry(): BannerFocusPlan | null {
      if (disposed || !focused) {
        return null;
      }
      failed = false;
      needsLoad = true;
      loadStartedThisFocus = false;
      requestKey += 1;
      return {
        shouldStartLoad: true,
        requestKey,
        retriedAfterBlur: false,
      };
    },

    dispose(): void {
      disposed = true;
      focused = false;
    },

    canStartLoad(): boolean {
      return (
        !disposed &&
        focused &&
        !failed &&
        !loadStartedThisFocus &&
        needsLoad
      );
    },

    getRequestKey: () => requestKey,
    getLoadStartCount: () => loadStartCount,
    isDisposed: () => disposed,
    isFocused: () => focused,
    hasFailed: () => failed,
  };
}

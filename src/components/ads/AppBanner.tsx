/**
 * Sticky Yandex banner for one of three placement groups.
 * Native BannerView is mounted only while the host screen is focused.
 * Collapses to zero height when load fails, keyboard is open, or the SDK is not ready.
 */

import { useFocusEffect, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Keyboard,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
  type AppStateStatus,
} from 'react-native';
import { BannerAdSize, BannerView } from 'yandex-mobile-ads';

import { shouldKeepReservedBannerSlot } from '@/components/ads/bannerSlot';
import { areStoreAdsEnabled } from '@/config/active-store';
import {
  type BannerPlacement,
  resolveRuntimeBannerUnitId,
} from '@/monetization/config';
import { createBannerFocusSession } from '@/monetization/ads/bannerFocusSession';
import {
  createBannerImpressionGate,
  type BannerImpressionGate,
} from '@/monetization/ads/bannerImpressionGate';
import { getBannerPlacementRetryScheduler } from '@/monetization/ads/bannerRetryScheduler';
import { normalizeAdErrorBucket } from '@/monetization/ads/errorBuckets';
import { Analytics } from '@/services/AnalyticsService';
import { InterstitialAdService } from '@/services/InterstitialAdService';

type AppBannerProps = {
  placement: BannerPlacement;
  disabled?: boolean;
  /**
   * Keep a reserved footer height while the ad loads so nearby controls
   * do not jump. Used on dense work surfaces such as knitting.
   */
  reserveSlot?: boolean;
};

/**
 * One banner per focused screen. Prefer layout flow (footer) over overlay.
 */
export function AppBanner({
  placement,
  disabled = false,
  reserveSlot = false,
}: AppBannerProps) {
  const { width } = useWindowDimensions();
  const isFocused = useIsFocused();
  const [retry] = useState(() => getBannerPlacementRetryScheduler(placement));
  const retryRef = useRef(retry);
  const sessionRef = useRef(createBannerFocusSession(retry.hasFailure()));
  const [impressionGate] = useState(createBannerImpressionGate);
  const instanceGenRef = useRef(0);
  const requestedKeyRef = useRef<number | null>(null);
  const [size, setSize] = useState<BannerAdSize | null>(null);
  const [failed, setFailed] = useState(retry.hasFailure());
  const [loaded, setLoaded] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [nativeMounted, setNativeMounted] = useState(false);
  const [requestKey, setRequestKey] = useState(0);
  const [sdkReady, setSdkReady] = useState(InterstitialAdService.isSdkReady());

  const adUnitId = resolveRuntimeBannerUnitId(placement);
  const bannerWidth = Math.max(320, Math.floor(width - 24));

  const canServeAdsNow = useCallback((): boolean => {
    return (
      areStoreAdsEnabled() &&
      !disabled &&
      InterstitialAdService.isSdkReady() &&
      !sessionRef.current.isDisposed() &&
      sessionRef.current.isFocused() &&
      AppState.currentState === 'active'
    );
  }, [disabled]);

  /**
   * Keyboard hid a pending size request. Reset the request key so the
   * load effect can call stickySize again, and bump generation so a late
   * cancelled Promise cannot apply a stale size.
   */
  const restartInterruptedLoad = useCallback(() => {
    sessionRef.current.interruptPendingLoad();
    if (!sessionRef.current.canStartLoad()) {
      return;
    }
    requestedKeyRef.current = null;
    instanceGenRef.current += 1;
    setLoaded(false);
    setSize(null);
  }, []);

  const fireRetry = useCallback(
    (attempt: number) => {
      if (!canServeAdsNow()) {
        return;
      }
      const plan = sessionRef.current.prepareTimedRetry();
      if (!plan) {
        return;
      }
      Analytics.bannerRetry({
        placement,
        retry_attempt: attempt,
        outcome: 'retry',
      });
      impressionGate.reset();
      requestedKeyRef.current = null;
      instanceGenRef.current += 1;
      setFailed(false);
      setLoaded(false);
      setSize(null);
      setRequestKey(plan.requestKey);
    },
    [canServeAdsNow, impressionGate, placement]
  );

  const scheduleBoundedRetry = useCallback(() => {
    const result = retryRef.current.scheduleAfterFailure(fireRetry);
    if (!canServeAdsNow()) retryRef.current.pause();
    if (result.kind === 'exhausted') {
      Analytics.bannerRetry({
        placement,
        outcome: 'exhausted',
      });
    }
  }, [canServeAdsNow, fireRetry, placement]);

  useEffect(() => {
    const id = setInterval(() => {
      const ready = InterstitialAdService.isSdkReady();
      setSdkReady((prev) => (prev === ready ? prev : ready));
    }, 400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const showEvt =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvt, () => {
      restartInterruptedLoad();
      setKeyboardOpen(true);
    });
    const hideSub = Keyboard.addListener(hideEvt, () => {
      // Restart a size request that the keyboard cancelled; do not spend retry budget.
      restartInterruptedLoad();
      setKeyboardOpen(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [restartInterruptedLoad]);

  useEffect(() => {
    const onAppState = (next: AppStateStatus) => {
      if (next !== 'active') {
        retryRef.current.pause();
        return;
      }
      if (!canServeAdsNow()) return;
      retryRef.current.resume(fireRetry);
    };
    const sub = AppState.addEventListener('change', onAppState);
    return () => {
      sub.remove();
    };
  }, [canServeAdsNow, fireRetry]);

  useFocusEffect(
    useCallback(() => {
      const plan = sessionRef.current.onFocus();
      if (canServeAdsNow()) retryRef.current.resume(fireRetry);
      setNativeMounted(true);
      if (plan.shouldStartLoad) {
        impressionGate.reset();
        requestedKeyRef.current = null;
        instanceGenRef.current += 1;
        setFailed(false);
        setLoaded(false);
        setSize(null);
        setRequestKey(plan.requestKey);
      }
      return () => {
        retryRef.current.pause();
        sessionRef.current.onBlur();
        sessionRef.current.markNativeReleased();
        setNativeMounted(false);
        setSize(null);
        instanceGenRef.current += 1;
        impressionGate.invalidate('blur');
      };
    }, [canServeAdsNow, fireRetry, impressionGate])
  );

  useEffect(() => {
    const session = sessionRef.current;
    const currentRetry = retryRef.current;
    const gate = impressionGate;
    return () => {
      currentRetry.pause();
      session.dispose();
      gate.invalidate('unmount');
    };
  }, [impressionGate]);

  useEffect(() => {
    if (
      disabled ||
      !sdkReady ||
      !isFocused ||
      !nativeMounted ||
      keyboardOpen
    ) {
      return;
    }
    if (!sessionRef.current.canStartLoad()) {
      return;
    }
    if (!sessionRef.current.markLoadStarted()) {
      return;
    }
    const key = sessionRef.current.getRequestKey();
    if (requestedKeyRef.current === key) {
      return;
    }
    requestedKeyRef.current = key;
    const generation = instanceGenRef.current;
    let cancelled = false;
    Analytics.bannerRequested({
      placement,
      outcome: 'app_request',
    });
    void BannerAdSize.stickySize(bannerWidth)
      .then((sticky) => {
        if (
          cancelled ||
          sessionRef.current.isDisposed() ||
          generation !== instanceGenRef.current
        ) {
          return;
        }
        setSize(sticky);
        setRequestKey(key);
      })
      .catch((error: unknown) => {
        if (
          cancelled ||
          sessionRef.current.isDisposed() ||
          generation !== instanceGenRef.current
        ) {
          return;
        }
        sessionRef.current.markLoadFailed();
        setFailed(true);
        setSize(null);
        Analytics.bannerLoadFailed({
          placement,
          error_category: normalizeAdErrorBucket(error),
          outcome: 'size_failed',
        });
        scheduleBoundedRetry();
      });
    return () => {
      cancelled = true;
    };
  }, [
    bannerWidth,
    disabled,
    isFocused,
    keyboardOpen,
    nativeMounted,
    placement,
    requestKey,
    scheduleBoundedRetry,
    sdkReady,
  ]);

  const handleLoaded = useCallback(() => {
    sessionRef.current.markLoadSucceeded();
    retryRef.current.resetAttempts();
    setLoaded(true);
    setFailed(false);
    Analytics.bannerLoaded({
      placement,
      outcome: 'loaded',
    });
  }, [placement]);

  const handleFailed = useCallback(
    (event: unknown) => {
      sessionRef.current.markLoadFailed();
      setFailed(true);
      setLoaded(false);
      Analytics.bannerLoadFailed({
        placement,
        error_category: normalizeAdErrorBucket(event),
        outcome: 'load_failed',
      });
      scheduleBoundedRetry();
    },
    [placement, scheduleBoundedRetry]
  );

  const handleImpression = useCallback(() => {
    Analytics.bannerImpression({
      placement,
      outcome: 'impressed',
    });
  }, [placement]);

  const keepReserved = shouldKeepReservedBannerSlot({
    reserveSlot,
    failed,
    sdkReady,
    keyboardOpen,
  });

  if (
    disabled ||
    !sdkReady ||
    !isFocused ||
    !nativeMounted ||
    failed ||
    keyboardOpen
  ) {
    return keepReserved ? (
      <View style={styles.reserved} pointerEvents="none" />
    ) : null;
  }

  if (!size) {
    return keepReserved ? (
      <View style={styles.reserved} pointerEvents="none" />
    ) : null;
  }

  return (
    <View
      style={[
        styles.wrap,
        reserveSlot && styles.reserved,
        !loaded && !reserveSlot && styles.collapsedPending,
      ]}
      pointerEvents={loaded ? 'auto' : 'none'}
    >
      <OwnedBannerView
        gate={impressionGate}
        requestKey={requestKey}
        key={`banner-${placement}-${requestKey}`}
        size={size}
        adRequest={{ adUnitId }}
        onAdLoaded={handleLoaded}
        onAdFailedToLoad={handleFailed}
        onAdImpression={handleImpression}
        style={styles.banner}
      />
    </View>
  );
}

function OwnedBannerView({
  gate,
  requestKey,
  onAdLoaded,
  onAdFailedToLoad,
  onAdImpression,
  ...props
}: {
  gate: BannerImpressionGate;
  requestKey: number;
  size: BannerAdSize;
  adRequest: { adUnitId: string };
  style: object;
  onAdLoaded: () => void;
  onAdFailedToLoad: (event: unknown) => void;
  onAdImpression: () => void;
}) {
  const [owner] = useState(() => gate.createOwner(requestKey));
  useEffect(() => () => gate.releaseOwner(owner), [gate, owner]);
  return (
    <BannerView
      {...props}
      onAdLoaded={() => {
        if (gate.onLoaded(owner)) onAdLoaded();
      }}
      onAdFailedToLoad={(event) => {
        if (gate.onFailed(owner)) onAdFailedToLoad(event);
      }}
      onAdImpression={() => {
        if (gate.onImpression(owner)) onAdImpression();
      }}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 8,
    paddingBottom: 4,
  },
  collapsedPending: {
    height: 0,
    overflow: 'hidden',
    paddingTop: 0,
    paddingBottom: 0,
  },
  reserved: {
    minHeight: 62,
    width: '100%',
  },
  banner: {
    alignSelf: 'center',
  },
});

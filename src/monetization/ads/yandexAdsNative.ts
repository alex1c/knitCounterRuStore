/**
 * Lazy Yandex Mobile Ads native bridge access.
 * Keeps imports resilient when the native module is missing (tests / web).
 */

import type { ComponentType } from 'react';
import { Platform } from 'react-native';

import { areStoreAdsEnabled } from '@/config/active-store';
import { noteYandexPrivacySignalsApplied } from '@/privacy/sdk-consent-bridge';

export type YandexAdsBridge = {
	MobileAds: {
		initialize: () => Promise<void>;
		enableLogging: (enable: boolean) => void;
		enableDebugErrorIndicator: (enable: boolean) => void;
		setUserConsent: (consent: boolean) => void;
		setLocationConsent: (consent: boolean) => void;
		setAgeRestrictedUser: (restricted: boolean) => void;
		pluginVersion?: string;
	};
	BannerView: ComponentType<{
		size: unknown;
		adRequest: { adUnitId: string };
		onAdLoaded?: () => void;
		onAdFailedToLoad?: (event: unknown) => void;
		onAdImpression?: (event?: unknown) => void;
		onAdClicked?: () => void;
		onAdClose?: () => void;
		style?: object;
	}>;
	BannerAdSize: {
		stickySize: (width: number) => Promise<unknown>;
	};
	InterstitialAdLoader: {
		create: () => Promise<{
			cancelLoading?: () => Promise<void>;
			loadAd: (params: { adUnitId: string }) => Promise<{
				show: () => Promise<void> | void;
				onAdShown?: (() => void) | null;
				onAdImpression?: ((impressionData?: unknown) => void) | null;
				onAdDismissed?: (() => void) | null;
				onAdFailedToShow?: ((error?: unknown) => void) | null;
			}>;
		}>;
	};
};

let cached: YandexAdsBridge | null | undefined;
/** Test-only override — bypasses Platform/require. */
let testOverride: YandexAdsBridge | null | undefined;

/** Loads the native Yandex Ads module, or null when unavailable. */
export function loadYandexAds(): YandexAdsBridge | null {
	if (testOverride !== undefined) {
		return testOverride;
	}
	if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
		cached = null;
		return null;
	}
	if (cached !== undefined) {
		return cached;
	}
	try {
		// eslint-disable-next-line @typescript-eslint/no-require-imports
		const mod = require('yandex-mobile-ads') as YandexAdsBridge;
		cached = mod;
		return mod;
	} catch {
		cached = null;
		return null;
	}
}

/** Inject a mock bridge for integration tests. */
export function __setYandexAdsModuleForTests(
	mod: YandexAdsBridge | null | undefined
): void {
	testOverride = mod;
}

/** Test helper — clear the lazy cache. */
export function __resetYandexAdsCacheForTests(): void {
	cached = undefined;
	testOverride = undefined;
}

export type InitializeYandexAdsOptions = {
	/**
	 * Honest personalization flag for this cold start.
	 * Pending / unknown must be passed as false.
	 */
	userConsent: boolean;
	/**
	 * When false, skip initialize even if the store gate is open
	 * (consent pending or policy denies serving).
	 */
	mayInitialize?: boolean;
};

/**
 * Consent-ordered initialize: setUserConsent + setLocationConsent(false)
 * before MobileAds.initialize. Store gate and mayInitialize both apply.
 */
export async function initializeYandexAds(
	options?: InitializeYandexAdsOptions
): Promise<boolean> {
	// Google Play stays uninitialized until owner activation flips the gate.
	if (!areStoreAdsEnabled()) {
		return false;
	}
	if (options?.mayInitialize === false) {
		return false;
	}
	const mod = loadYandexAds();
	if (!mod) {
		return false;
	}
	try {
		const userConsent = options?.userConsent ?? false;
		// Consent-before-init: honest personalization + zero location every cold start.
		mod.MobileAds.setUserConsent(userConsent);
		mod.MobileAds.setLocationConsent(false);
		noteYandexPrivacySignalsApplied({
			userConsent,
			locationConsent: false,
		});
		await mod.MobileAds.initialize();
		return true;
	} catch {
		return false;
	}
}

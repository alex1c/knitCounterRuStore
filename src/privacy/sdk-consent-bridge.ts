/**
 * Applies purpose consent to Yandex Mobile Ads privacy APIs.
 *
 * Official Yandex Android SDK 8 GDPR docs:
 * https://ads.yandex.com/helpcenter/en/dev/android/gdpr
 * - setUserConsent must be passed on every cold launch.
 * - Undecided / pending / null is treated as false (never as permission).
 * - Location consent is always forced false (no geolocation product).
 *
 * Does not call MobileAds.initialize() — monetization bootstrap owns init
 * after store gates + regional policy allow serving.
 *
 * Uses a lazy require of the ads bridge helper to avoid a circular import
 * with yandexAdsNative (which only notes applied signals back into this module).
 */

let lastAppliedAdsConsent: boolean | null = null;
let lastAppliedLocationConsent: boolean | null = null;

type AdsBridge = {
	MobileAds: {
		setUserConsent: (consent: boolean) => void;
		setLocationConsent: (consent: boolean) => void;
	};
};

function loadBridge(): AdsBridge | null {
	try {
		// Lazy require avoids circular init with yandexAdsNative.
		// eslint-disable-next-line @typescript-eslint/no-require-imports
		const mod = require('@/monetization/ads/yandexAdsNative') as {
			loadYandexAds: () => AdsBridge | null;
		};
		return mod.loadYandexAds();
	} catch {
		return null;
	}
}

/** Resets bridge state for unit tests. */
export function resetSdkConsentBridgeForTests(): void {
	lastAppliedAdsConsent = null;
	lastAppliedLocationConsent = null;
}

/**
 * Pushes GDPR-style userConsent into Yandex Mobile Ads.
 * @param force When true, re-call the native setter even if unchanged —
 * used after async races so a stale granted cannot stick.
 */
export function applyYandexUserConsent(
	enabled: boolean,
	options?: { force?: boolean }
): void {
	if (!options?.force && lastAppliedAdsConsent === enabled) {
		return;
	}
	try {
		const sdk = loadBridge();
		if (!sdk) {
			return;
		}
		sdk.MobileAds.setUserConsent(enabled);
		lastAppliedAdsConsent = enabled;
	} catch {
		/* Native module may be unavailable in Jest / incomplete native builds */
	}
}

/** Explicit denial helper for pending / fail-closed paths. */
export function applyYandexUserConsentDenied(options?: {
	force?: boolean;
}): void {
	applyYandexUserConsent(false, options);
}

/**
 * ZERO LOCATION — never grant Yandex advertising location consent.
 * Call on every cold start alongside setUserConsent.
 */
export function applyYandexLocationConsentDenied(options?: {
	force?: boolean;
}): void {
	if (!options?.force && lastAppliedLocationConsent === false) {
		return;
	}
	try {
		const sdk = loadBridge();
		if (!sdk) {
			return;
		}
		sdk.MobileAds.setLocationConsent(false);
		lastAppliedLocationConsent = false;
	} catch {
		/* Native module may be unavailable */
	}
}

/** Last applied setUserConsent for tests. */
export function getLastAppliedYandexUserConsentForTests(): boolean | null {
	return lastAppliedAdsConsent;
}

/**
 * Sync bridge RAM after a direct native call from initializeYandexAds.
 */
export function noteYandexPrivacySignalsApplied(input: {
	userConsent: boolean;
	locationConsent: false;
}): void {
	lastAppliedAdsConsent = input.userConsent;
	lastAppliedLocationConsent = input.locationConsent;
}

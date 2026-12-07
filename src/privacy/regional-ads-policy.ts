/**
 * ForestMusic regional advertising policy engine for Knit Counter (G2.5.2).
 *
 * Option F (availability-first):
 * - Maximize lawful ad availability; no voluntary global ads kill switch.
 * - UNKNOWN ≠ EEA; UNKNOWN ≠ affirmative personalization consent.
 * - Personalization refuse → setUserConsent(false); keep requesting ads when
 *   serveAdsWhenPersonalizationDenied is true.
 * - No Play Billing / GeoIP / GPS. Region comes from store heuristic or
 *   explicit EXPO_PUBLIC_PRIVACY_REGION override only.
 */

import type { StoreId } from '@/config/store';

/** Target modes for regional UX + gates. */
export type RegionalAdsMode =
	| 'STANDARD_AD_SUPPORTED'
	| 'CONSENT_REQUIRED'
	| 'REGIONAL_OPT_OUT_REQUIRED'
	| 'AVAILABILITY_FIRST';

/**
 * Coarse privacy region codes used for policy selection.
 * Not a claim of precise legal jurisdiction.
 */
export type PrivacyRegionCode =
	| 'RU'
	| 'EEA_UK_CH'
	| 'US'
	| 'BR'
	| 'OTHER'
	| 'UNKNOWN';

export type RegionalPolicyImplementationStatus =
	| 'verified'
	| 'scaffolded_not_activated';

export type RegionalAdsPolicyDecision = {
	mode: RegionalAdsMode;
	effectiveMode: RegionalAdsMode;
	region: PrivacyRegionCode;
	storeId: StoreId;
	implementationStatus: RegionalPolicyImplementationStatus;
	/**
	 * When true, advertising may start only after a durable availability /
	 * personalization decision exists (CONSENT_REQUIRED).
	 */
	adsServingRequiresExplicitGrant: boolean;
	/**
	 * When true, setUserConsent(true) only after personalization === 'granted'.
	 */
	personalizationRequiresExplicitGrant: boolean;
	/** Global “disable all ads” switch — always false. */
	showAdsAvailabilityToggle: boolean;
	/** Show personalization control when separable from availability. */
	showPersonalizationControl: boolean;
	showAnalyticsToggle: boolean;
	/** First-run collects an explicit personalization choice. */
	firstRunShowsPersonalizationChoice: boolean;
	/** First-run shows monetization notice (app is ad-supported). */
	firstRunShowsMonetizationNotice: boolean;
	/**
	 * Default Yandex setUserConsent after availability is acknowledged when
	 * personalizationRequiresExplicitGrant is false (STANDARD / US opt-out).
	 */
	defaultYandexUserConsent: boolean;
	/**
	 * When true, personalization === 'denied' still allows ad requests with
	 * setUserConsent(false).
	 */
	serveAdsWhenPersonalizationDenied: boolean;
	sourceUrls: readonly string[];
	notes: string;
};

export type ResolveRegionalAdsPolicyInput = {
	storeId: StoreId;
	/**
	 * Explicit region from owner/test config (`EXPO_PUBLIC_PRIVACY_REGION`).
	 * Never inferred from device sensors.
	 */
	explicitRegion?: string | null;
};

const YANDEX_GDPR =
	'https://ads.yandex.com/helpcenter/en/dev/android/gdpr';
const YANDEX_QUICK_START =
	'https://ads.yandex.com/helpcenter/en/dev/android/quick-start';
const YANDEX_PRIVACY =
	'https://yandex.com/legal/international_ads_privacy_policy/en/';
const GOOGLE_PLAY_ADS =
	'https://support.google.com/googleplay/android-developer/answer/9857753';
const RU_152_FZ =
	'https://www.consultant.ru/document/cons_doc_LAW_61801/';

const OPTION_F_SOURCES = [
	YANDEX_GDPR,
	YANDEX_QUICK_START,
	YANDEX_PRIVACY,
	GOOGLE_PLAY_ADS,
] as const;

/**
 * Parse owner/test region tokens into PrivacyRegionCode.
 */
export function parsePrivacyRegionCode(
	raw: string | null | undefined
): PrivacyRegionCode | null {
	if (raw == null) {
		return null;
	}
	const normalized = raw.trim().toUpperCase();
	if (normalized === '' || normalized === 'AUTO') {
		return null;
	}
	if (normalized === 'RU' || normalized === 'RUSSIA') {
		return 'RU';
	}
	if (
		normalized === 'EEA' ||
		normalized === 'EU' ||
		normalized === 'UK' ||
		normalized === 'CH' ||
		normalized === 'EEA_UK_CH' ||
		normalized === 'DE' ||
		normalized === 'GERMANY'
	) {
		return 'EEA_UK_CH';
	}
	if (normalized === 'US' || normalized === 'USA') {
		return 'US';
	}
	if (normalized === 'BR' || normalized === 'BRAZIL') {
		return 'BR';
	}
	if (
		normalized === 'TR' ||
		normalized === 'TURKEY' ||
		normalized === 'OTHER'
	) {
		return 'OTHER';
	}
	if (normalized === 'UNKNOWN') {
		return 'UNKNOWN';
	}
	return null;
}

/**
 * Read EXPO_PUBLIC_PRIVACY_REGION / embedded expo.extra.privacyRegion.
 */
export function readExplicitPrivacyRegionFromEnv(
	env?: NodeJS.ProcessEnv
): PrivacyRegionCode | null {
	if (env) {
		return parsePrivacyRegionCode(env.EXPO_PUBLIC_PRIVACY_REGION);
	}
	const fromProcess = parsePrivacyRegionCode(
		process.env.EXPO_PUBLIC_PRIVACY_REGION
	);
	if (fromProcess) {
		return fromProcess;
	}
	try {
		// eslint-disable-next-line @typescript-eslint/no-require-imports
		const Constants = require('expo-constants').default as {
			expoConfig?: { extra?: { privacyRegion?: string } };
		};
		return parsePrivacyRegionCode(
			Constants.expoConfig?.extra?.privacyRegion
		);
	} catch {
		return null;
	}
}

/**
 * Store channel is a weak distribution signal only — never GPS proof.
 * RuStore → RU; Google Play without override → UNKNOWN.
 */
export function resolvePrivacyRegion(input: {
	storeId: StoreId;
	explicitRegion?: string | null;
}): { region: PrivacyRegionCode; signalNotes: string } {
	const explicit =
		parsePrivacyRegionCode(input.explicitRegion) ??
		readExplicitPrivacyRegionFromEnv();
	if (explicit) {
		return {
			region: explicit,
			signalNotes: `explicit_region=${explicit}.`,
		};
	}
	if (input.storeId === 'rustore') {
		return {
			region: 'RU',
			signalNotes: 'store_heuristic=rustore→RU.',
		};
	}
	return {
		region: 'UNKNOWN',
		signalNotes: 'store_heuristic=googleplay→UNKNOWN (no Billing).',
	};
}

/** Map region → preferred mode before activation gating. */
export function preferredModeForRegion(
	region: PrivacyRegionCode
): RegionalAdsMode {
	switch (region) {
		case 'RU':
			return 'STANDARD_AD_SUPPORTED';
		case 'EEA_UK_CH':
		case 'BR':
			return 'CONSENT_REQUIRED';
		case 'US':
			return 'REGIONAL_OPT_OUT_REQUIRED';
		case 'OTHER':
		case 'UNKNOWN':
		default:
			return 'AVAILABILITY_FIRST';
	}
}

function decisionForStandard(input: {
	mode: RegionalAdsMode;
	region: PrivacyRegionCode;
	storeId: StoreId;
	notes: string;
}): RegionalAdsPolicyDecision {
	return {
		mode: input.mode,
		effectiveMode: 'STANDARD_AD_SUPPORTED',
		region: input.region,
		storeId: input.storeId,
		implementationStatus: 'verified',
		adsServingRequiresExplicitGrant: false,
		personalizationRequiresExplicitGrant: false,
		showAdsAvailabilityToggle: false,
		showPersonalizationControl: false,
		showAnalyticsToggle: true,
		firstRunShowsPersonalizationChoice: false,
		firstRunShowsMonetizationNotice: true,
		defaultYandexUserConsent: true,
		serveAdsWhenPersonalizationDenied: false,
		sourceUrls: [YANDEX_GDPR, YANDEX_QUICK_START, RU_152_FZ, GOOGLE_PLAY_ADS],
		notes: input.notes,
	};
}

/**
 * GDPR-class: personalization consent required; ads keep serving after refuse.
 */
function decisionForConsentRequired(input: {
	mode: RegionalAdsMode;
	region: PrivacyRegionCode;
	storeId: StoreId;
	notes: string;
}): RegionalAdsPolicyDecision {
	return {
		mode: input.mode,
		effectiveMode: 'CONSENT_REQUIRED',
		region: input.region,
		storeId: input.storeId,
		implementationStatus: 'verified',
		adsServingRequiresExplicitGrant: true,
		personalizationRequiresExplicitGrant: true,
		showAdsAvailabilityToggle: false,
		showPersonalizationControl: true,
		showAnalyticsToggle: true,
		firstRunShowsPersonalizationChoice: true,
		firstRunShowsMonetizationNotice: true,
		defaultYandexUserConsent: false,
		serveAdsWhenPersonalizationDenied: true,
		sourceUrls: OPTION_F_SOURCES,
		notes: input.notes,
	};
}

/**
 * UNKNOWN / OTHER / US availability-first: ads on after notice; no EEA wall;
 * setUserConsent follows personalization when required, else policy default.
 */
function decisionForAvailabilityFirst(input: {
	mode: RegionalAdsMode;
	region: PrivacyRegionCode;
	storeId: StoreId;
	notes: string;
	optOutStyle: boolean;
}): RegionalAdsPolicyDecision {
	if (input.optOutStyle) {
		return {
			mode: input.mode,
			effectiveMode: 'REGIONAL_OPT_OUT_REQUIRED',
			region: input.region,
			storeId: input.storeId,
			// US scaffold — verified structurally; counsel activation still open.
			implementationStatus: 'scaffolded_not_activated',
			adsServingRequiresExplicitGrant: false,
			personalizationRequiresExplicitGrant: false,
			showAdsAvailabilityToggle: false,
			showPersonalizationControl: true,
			showAnalyticsToggle: true,
			firstRunShowsPersonalizationChoice: false,
			firstRunShowsMonetizationNotice: true,
			defaultYandexUserConsent: true,
			serveAdsWhenPersonalizationDenied: true,
			sourceUrls: OPTION_F_SOURCES,
			notes: input.notes,
		};
	}
	return {
		mode: input.mode,
		effectiveMode: 'AVAILABILITY_FIRST',
		region: input.region,
		storeId: input.storeId,
		implementationStatus: 'verified',
		adsServingRequiresExplicitGrant: false,
		personalizationRequiresExplicitGrant: true,
		showAdsAvailabilityToggle: false,
		showPersonalizationControl: true,
		showAnalyticsToggle: true,
		firstRunShowsPersonalizationChoice: false,
		firstRunShowsMonetizationNotice: true,
		defaultYandexUserConsent: false,
		serveAdsWhenPersonalizationDenied: true,
		sourceUrls: OPTION_F_SOURCES,
		notes: input.notes,
	};
}

/** Resolve regional advertising policy for the active distribution. */
export function resolveRegionalAdsPolicy(
	input: ResolveRegionalAdsPolicyInput
): RegionalAdsPolicyDecision {
	const { region, signalNotes } = resolvePrivacyRegion({
		storeId: input.storeId,
		explicitRegion: input.explicitRegion,
	});
	const preferred = preferredModeForRegion(region);

	if (preferred === 'STANDARD_AD_SUPPORTED') {
		return decisionForStandard({
			mode: 'STANDARD_AD_SUPPORTED',
			region,
			storeId: input.storeId,
			notes: `${signalNotes} STANDARD: monetization notice; setUserConsent follows default after notice; notice ≠ personalization consent claim.`,
		});
	}

	if (preferred === 'CONSENT_REQUIRED') {
		return decisionForConsentRequired({
			mode: 'CONSENT_REQUIRED',
			region,
			storeId: input.storeId,
			notes:
				`${signalNotes} CONSENT_REQUIRED: personalization UI; ` +
				`refuse → setUserConsent(false) + continue ad requests; ` +
				`no global ads kill switch.`,
		});
	}

	if (preferred === 'REGIONAL_OPT_OUT_REQUIRED') {
		return decisionForAvailabilityFirst({
			mode: 'REGIONAL_OPT_OUT_REQUIRED',
			region,
			storeId: input.storeId,
			optOutStyle: true,
			notes:
				`${signalNotes} US-style opt-out scaffold: ads + default personalization ` +
				`after monetization notice; withdrawal in Privacy settings.`,
		});
	}

	return decisionForAvailabilityFirst({
		mode: 'AVAILABILITY_FIRST',
		region,
		storeId: input.storeId,
		optOutStyle: false,
		notes:
			`${signalNotes} AVAILABILITY_FIRST: UNKNOWN≠EEA; UNKNOWN≠consent; ` +
			`monetization notice; setUserConsent(false) until personalization ` +
			`granted; ads still request after refuse.`,
	});
}

/**
 * Whether optional ads may serve for this policy + durable decisions.
 * Personalization deny does not kill ads when serve-after-refuse applies.
 */
export function canServeAdsUnderRegionalPolicy(
	decision: RegionalAdsPolicyDecision,
	adsAvailability: PurposeLike,
	personalization: PurposeLike
): boolean {
	if (decision.adsServingRequiresExplicitGrant) {
		// CONSENT_REQUIRED: any recorded personalization answer unlocks serving.
		if (personalization === 'granted') {
			return true;
		}
		if (
			personalization === 'denied' &&
			decision.serveAdsWhenPersonalizationDenied
		) {
			return true;
		}
		return false;
	}

	// STANDARD / AVAILABILITY_FIRST / US opt-out: notice ack unlocks serving.
	if (adsAvailability === 'granted') {
		return true;
	}
	if (
		adsAvailability === 'denied' &&
		decision.serveAdsWhenPersonalizationDenied
	) {
		return true;
	}
	return false;
}

type PurposeLike = 'granted' | 'denied' | null;

/** Yandex setUserConsent boolean for the active policy + purposes. */
export function resolveYandexUserConsentForPolicy(
	decision: RegionalAdsPolicyDecision,
	adsAvailability: PurposeLike,
	personalization: PurposeLike
): boolean {
	if (decision.personalizationRequiresExplicitGrant) {
		return personalization === 'granted';
	}
	// STANDARD / US opt-out: default after notice; honor explicit personalization deny.
	if (personalization === 'denied') {
		return false;
	}
	if (personalization === 'granted') {
		return true;
	}
	if (adsAvailability === 'granted') {
		return decision.defaultYandexUserConsent;
	}
	return false;
}

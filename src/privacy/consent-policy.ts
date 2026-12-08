/**
 * Store-aware consent policy for AppMetrica + Yandex Mobile Ads (Option F).
 *
 * Store gates may be open (G2.5.6c); regional policy + purpose decisions still
 * gate SDK init and Yandex setUserConsent independently of store channel flags.
 */

import type { StoreId } from '@/config/store';

import type {
	PersistedPrivacyConsent,
	PurposeDecision,
} from './consent-types';
import {
	canServeAdsUnderRegionalPolicy,
	resolveRegionalAdsPolicy,
	resolveYandexUserConsentForPolicy,
	type RegionalAdsPolicyDecision,
} from './regional-ads-policy';

export type ConsentRequirement = {
	requiresExplicitConsent: boolean;
	reason: string;
	isFirstPartyGateOnly: boolean;
	/** Snapshot of the regional engine decision used for UI + gates. */
	regional: RegionalAdsPolicyDecision;
};

export function resolveConsentRequirement(input: {
	storeId: StoreId;
	isProductionRuntime: boolean;
	explicitRegion?: string | null;
}): ConsentRequirement {
	const regional = resolveRegionalAdsPolicy({
		storeId: input.storeId,
		explicitRegion: input.explicitRegion,
	});

	if (!input.isProductionRuntime) {
		return {
			requiresExplicitConsent: false,
			reason: 'development_runtime',
			isFirstPartyGateOnly: true,
			regional,
		};
	}

	if (regional.effectiveMode === 'STANDARD_AD_SUPPORTED') {
		return {
			requiresExplicitConsent: true,
			reason: 'production_standard_ad_supported_monetization_notice',
			isFirstPartyGateOnly: true,
			regional,
		};
	}

	if (input.storeId === 'rustore') {
		return {
			requiresExplicitConsent: true,
			reason: 'production_rustore_consent_required_fallback',
			isFirstPartyGateOnly: true,
			regional,
		};
	}

	return {
		requiresExplicitConsent: true,
		reason: 'production_googleplay_first_party',
		isFirstPartyGateOnly: true,
		regional,
	};
}

/**
 * True when a required first-run prompt has not been completed.
 * STANDARD / AVAILABILITY_FIRST: monetization notice (ads) required.
 * CONSENT_REQUIRED: personalization + analytics must be decided.
 */
export function isConsentPending(
	state: Pick<
		PersistedPrivacyConsent,
		'analytics' | 'ads' | 'personalization'
	>,
	requirement: ConsentRequirement
): boolean {
	if (!requirement.requiresExplicitConsent) {
		return false;
	}
	if (requirement.regional.adsServingRequiresExplicitGrant) {
		return state.personalization === null || state.analytics === null;
	}
	// Monetization notice path — availability ack clears first-run pending.
	return state.ads === null;
}

export function canEnableAnalytics(
	analytics: PurposeDecision | null,
	requirement: ConsentRequirement
): boolean {
	if (!requirement.requiresExplicitConsent) {
		return true;
	}
	return analytics === 'granted';
}

export function canEnableAds(
	state: Pick<PersistedPrivacyConsent, 'ads' | 'personalization'>,
	requirement: ConsentRequirement
): boolean {
	if (!requirement.requiresExplicitConsent) {
		return true;
	}
	return canServeAdsUnderRegionalPolicy(
		requirement.regional,
		state.ads,
		state.personalization
	);
}

/** Yandex setUserConsent for the active policy + durable purposes. */
export function resolveYandexUserConsent(
	state: Pick<PersistedPrivacyConsent, 'ads' | 'personalization'>,
	requirement: ConsentRequirement
): boolean {
	return resolveYandexUserConsentForPolicy(
		requirement.regional,
		state.ads,
		state.personalization
	);
}

/**
 * Whether the first-run modal should be presented for this build.
 * Play production keeps ads/analytics SDKs off; UI still runs on RuStore,
 * QA, and when forced for policy harnesses.
 */
export function shouldPresentConsentModal(input: {
	pending: boolean;
	adsStoreEnabled: boolean;
	isQa: boolean;
	forceUi?: boolean;
}): boolean {
	if (!input.pending) {
		return false;
	}
	if (input.forceUi) {
		return true;
	}
	if (input.isQa) {
		return true;
	}
	return input.adsStoreEnabled;
}

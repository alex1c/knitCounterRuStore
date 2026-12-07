/**
 * Non-React consent orchestrator for bootstrap + UI.
 *
 * Rules:
 * - Fail closed before any optional SDK work.
 * - Persist before enabling new grants.
 * - Withdrawals apply immediately to Yandex consent / analytics gates.
 * - Store gates (optionalAdsEnabled / optionalAnalyticsEnabled) remain
 *   authoritative for production Play — policy never bypasses them.
 */

import {
	areStoreAdsEnabled,
	areStoreAnalyticsEnabled,
	getActiveAppVariant,
	getActiveStoreId,
	isQaAppVariant,
} from '@/config/active-store';

import {
	canEnableAds,
	canEnableAnalytics,
	isConsentPending,
	resolveConsentRequirement,
	resolveYandexUserConsent,
	shouldPresentConsentModal,
	type ConsentRequirement,
} from './consent-policy';
import {
	bindConsentSettings,
	readPersistedPrivacyConsent,
	writePersistedPrivacyConsent,
} from './consent-persistence';
import type {
	PersistedPrivacyConsent,
	PurposeDecision,
} from './consent-types';
import {
	applyYandexLocationConsentDenied,
	applyYandexUserConsent,
} from './sdk-consent-bridge';
import type { SettingsRepository } from '@/repositories/SettingsRepository';

export type ConsentSnapshot = {
	ready: boolean;
	requirement: ConsentRequirement;
	state: PersistedPrivacyConsent;
	pending: boolean;
	adsAllowed: boolean;
	analyticsAllowed: boolean;
	yandexUserConsent: boolean;
	presentModal: boolean;
};

let snapshot: ConsentSnapshot | null = null;
let saveGeneration = 0;
const listeners = new Set<(next: ConsentSnapshot) => void>();

function isProductionRuntime(): boolean {
	const variant = getActiveAppVariant();
	if (variant === 'production') {
		return true;
	}
	if (variant === 'qa') {
		return true;
	}
	return typeof __DEV__ === 'boolean' ? !__DEV__ : true;
}

function readForceConsentUi(): boolean {
	return (
		process.env.EXPO_PUBLIC_FORCE_CONSENT_UI === '1' ||
		process.env.EXPO_PUBLIC_FORCE_CONSENT_UI === 'true'
	);
}

function buildSnapshot(state: PersistedPrivacyConsent): ConsentSnapshot {
	const requirement = resolveConsentRequirement({
		storeId: getActiveStoreId(),
		isProductionRuntime: isProductionRuntime(),
	});
	const pending = isConsentPending(state, requirement);
	const policyAdsAllowed = canEnableAds(state, requirement);
	const policyAnalyticsAllowed = canEnableAnalytics(
		state.analytics,
		requirement
	);
	const yandexUserConsent = resolveYandexUserConsent(state, requirement);

	// Store gates remain closed on Play until owner activation.
	const adsAllowed = areStoreAdsEnabled() && policyAdsAllowed;
	const analyticsAllowed =
		areStoreAnalyticsEnabled() && policyAnalyticsAllowed;

	return {
		ready: true,
		requirement,
		state,
		pending,
		adsAllowed,
		analyticsAllowed,
		yandexUserConsent,
		presentModal: shouldPresentConsentModal({
			pending,
			adsStoreEnabled: areStoreAdsEnabled(),
			isQa: isQaAppVariant(),
			forceUi: readForceConsentUi(),
		}),
	};
}

function publish(next: ConsentSnapshot): void {
	snapshot = next;
	for (const listener of listeners) {
		listener(next);
	}
}

/** Apply Yandex privacy setters for the current snapshot (no initialize). */
export function applySdkPrivacySignals(next: ConsentSnapshot): void {
	applyYandexLocationConsentDenied({ force: true });
	// Always push an honest value. Pending / denied / unavailable → false.
	applyYandexUserConsent(next.yandexUserConsent, { force: true });
}

/**
 * Bind settings and restore durable consent. Call once DB is ready,
 * before optional SDK initialize.
 */
export function bootstrapConsent(
	settingsRepository: SettingsRepository
): ConsentSnapshot {
	bindConsentSettings(settingsRepository);
	// Fail closed signals before restore / init.
	applyYandexLocationConsentDenied({ force: true });
	applyYandexUserConsent(false, { force: true });

	const raw = readPersistedPrivacyConsent();
	const next = buildSnapshot(raw);
	applySdkPrivacySignals(next);
	publish(next);
	return next;
}

/** Latest snapshot (null before bootstrapConsent). */
export function getConsentSnapshot(): ConsentSnapshot | null {
	return snapshot;
}

/** Subscribe to consent changes (UI). Returns unsubscribe. */
export function subscribeConsent(
	listener: (next: ConsentSnapshot) => void
): () => void {
	listeners.add(listener);
	if (snapshot) {
		listener(snapshot);
	}
	return () => {
		listeners.delete(listener);
	};
}

/**
 * Persist purpose decisions. Withdrawals apply immediately; new grants
 * become active only after a successful write.
 */
export async function saveConsentPurposes(input: {
	ads: PurposeDecision | null;
	personalization: PurposeDecision | null;
	analytics: PurposeDecision | null;
}): Promise<ConsentSnapshot> {
	const generation = ++saveGeneration;
	const previous = snapshot;

	// Immediate fail-closed for withdrawals so a race cannot leave granted on.
	if (
		input.personalization === 'denied' ||
		input.personalization === null ||
		input.ads === 'denied' ||
		input.ads === null
	) {
		applyYandexLocationConsentDenied({ force: true });
		applyYandexUserConsent(false, { force: true });
	}

	const written = writePersistedPrivacyConsent(input);
	if (generation !== saveGeneration) {
		// A newer save won the race — rebuild from disk.
		const latest = buildSnapshot(readPersistedPrivacyConsent());
		applySdkPrivacySignals(latest);
		publish(latest);
		return latest;
	}

	const next = buildSnapshot(written);
	applySdkPrivacySignals(next);
	publish(next);

	// If write somehow lost grants relative to a concurrent withdraw, keep closed.
	if (
		previous &&
		previous.yandexUserConsent &&
		!next.yandexUserConsent
	) {
		applyYandexUserConsent(false, { force: true });
	}
	return next;
}

/** Acknowledge monetization notice (STANDARD / AVAILABILITY_FIRST). */
export async function acknowledgeMonetizationNotice(options?: {
	/** RuStore recommended default: enable analytics with notice Continue. */
	grantAnalytics?: boolean;
}): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: 'granted',
		personalization: current.personalization,
		analytics:
			options?.grantAnalytics === true
				? 'granted'
				: current.analytics,
	});
}

/** Record personalization + analytics for CONSENT_REQUIRED first-run. */
export async function completeConsentRequiredChoices(input: {
	personalization: PurposeDecision;
	analytics: PurposeDecision;
}): Promise<ConsentSnapshot> {
	return saveConsentPurposes({
		// Availability follows the personalization decision under Option F
		// (refuse still allows serving — ads stays granted for availability).
		ads: 'granted',
		personalization: input.personalization,
		analytics: input.analytics,
	});
}

/** Withdraw optional analytics (ads availability unchanged). */
export async function setAnalyticsDecision(
	analytics: PurposeDecision
): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: current.ads,
		personalization: current.personalization,
		analytics,
	});
}

/** Grant or deny personalization without an ads kill switch. */
export async function setPersonalizationDecision(
	personalization: PurposeDecision
): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: current.ads ?? 'granted',
		personalization,
		analytics: current.analytics,
	});
}

/** Withdraw optional purposes (personalization + analytics). Ads stay available. */
export async function withdrawOptionalConsent(): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: current.ads ?? 'granted',
		personalization: 'denied',
		analytics: 'denied',
	});
}

/** Test helper — clear controller RAM. */
export function __resetConsentControllerForTests(): void {
	snapshot = null;
	saveGeneration = 0;
	listeners.clear();
}

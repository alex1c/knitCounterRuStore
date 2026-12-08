/**
 * Non-React consent orchestrator for bootstrap + UI (G2.5.4).
 *
 * Rules:
 * - Fail closed before any optional SDK work.
 * - Persist before enabling new grants; withdrawals apply immediately.
 * - Never invent ads='granted' without a monetization notice / first-run ack.
 * - Notice ≠ personalization; notice ≠ analytics.
 * - Store gates remain authoritative for production Play.
 */

import {
	areStoreAdsEnabled,
	areStoreAnalyticsEnabled,
	getActiveAppVariant,
	getActiveStoreId,
	isQaAppVariant,
} from '@/config/active-store';
import {
	Analytics,
	setAnalyticsTransmissionEnabled,
} from '@/services/AnalyticsService';
import type { SettingsRepository } from '@/repositories/SettingsRepository';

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

export type ConsentPurposeInput = {
	ads: PurposeDecision | null;
	personalization: PurposeDecision | null;
	analytics: PurposeDecision | null;
};

export type ConsentSnapshot = {
	ready: boolean;
	requirement: ConsentRequirement;
	state: PersistedPrivacyConsent;
	pending: boolean;
	adsAllowed: boolean;
	analyticsAllowed: boolean;
	yandexUserConsent: boolean;
	presentModal: boolean;
	/** Last persistence failure message; cleared after a successful save. */
	persistError: string | null;
	/** Last purposes that failed to persist — used by retry UI. */
	pendingRetry: ConsentPurposeInput | null;
};

let snapshot: ConsentSnapshot | null = null;
let saveGeneration = 0;
const listeners = new Set<(next: ConsentSnapshot) => void>();

function isProductionRuntime(): boolean {
	const variant = getActiveAppVariant();
	if (variant === 'production' || variant === 'qa') {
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

function buildSnapshot(
	state: PersistedPrivacyConsent,
	extras?: {
		persistError?: string | null;
		pendingRetry?: ConsentPurposeInput | null;
	}
): ConsentSnapshot {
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
		persistError: extras?.persistError ?? null,
		pendingRetry: extras?.pendingRetry ?? null,
	};
}

function publish(next: ConsentSnapshot): void {
	snapshot = next;
	for (const listener of listeners) {
		listener(next);
	}
}

/** Push Yandex + AppMetrica privacy signals for the snapshot (no ads init). */
export function applySdkPrivacySignals(next: ConsentSnapshot): void {
	applyYandexLocationConsentDenied({ force: true });
	applyYandexUserConsent(next.yandexUserConsent, { force: true });
	setAnalyticsTransmissionEnabled(next.analyticsAllowed);
	if (next.analyticsAllowed) {
		// Once per process — safe under bootstrap + subscribe races.
		Analytics.appOpen();
	}
}

/**
 * Bind settings and restore durable consent. Call once DB is ready,
 * before optional SDK initialize.
 */
export function bootstrapConsent(
	settingsRepository: SettingsRepository
): ConsentSnapshot {
	bindConsentSettings(settingsRepository);
	applyYandexLocationConsentDenied({ force: true });
	applyYandexUserConsent(false, { force: true });
	setAnalyticsTransmissionEnabled(false);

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

function applyImmediateWithdrawals(input: ConsentPurposeInput): void {
	if (
		input.personalization === 'denied' ||
		input.personalization === null
	) {
		applyYandexLocationConsentDenied({ force: true });
		applyYandexUserConsent(false, { force: true });
	}
	if (input.analytics === 'denied' || input.analytics === null) {
		setAnalyticsTransmissionEnabled(false);
	}
}

/**
 * Persist purpose decisions. Withdrawals apply immediately; new grants
 * become active only after a successful write. Persistence failures keep a
 * retry payload and never newly enable SDKs.
 */
export async function saveConsentPurposes(
	input: ConsentPurposeInput
): Promise<ConsentSnapshot> {
	const generation = ++saveGeneration;
	const previous = snapshot;
	const previousState =
		previous?.state ?? readPersistedPrivacyConsent();

	applyImmediateWithdrawals(input);

	let written: PersistedPrivacyConsent;
	try {
		written = writePersistedPrivacyConsent(input);
	} catch (err) {
		const message =
			err instanceof Error ? err.message : 'consent_persist_failed';
		// Keep fail-closed signals already applied for withdrawals.
		const failed = buildSnapshot(previousState, {
			persistError: message,
			pendingRetry: input,
		});
		// Do not enable new grants after a failed write.
		applyYandexUserConsent(
			resolveYandexUserConsent(previousState, failed.requirement),
			{ force: true }
		);
		setAnalyticsTransmissionEnabled(failed.analyticsAllowed);
		publish(failed);
		return failed;
	}

	if (generation !== saveGeneration) {
		const latest = buildSnapshot(readPersistedPrivacyConsent());
		applySdkPrivacySignals(latest);
		publish(latest);
		return latest;
	}

	const next = buildSnapshot(written, {
		persistError: null,
		pendingRetry: null,
	});
	applySdkPrivacySignals(next);
	publish(next);

	if (previous?.yandexUserConsent && !next.yandexUserConsent) {
		applyYandexUserConsent(false, { force: true });
	}
	if (previous?.analyticsAllowed && !next.analyticsAllowed) {
		setAnalyticsTransmissionEnabled(false);
	}
	return next;
}

/** Retry the last failed persistence payload. */
export async function retryConsentPersist(): Promise<ConsentSnapshot> {
	const retry = snapshot?.pendingRetry;
	if (!retry) {
		return (
			snapshot ??
			buildSnapshot(readPersistedPrivacyConsent(), {
				persistError: 'consent_retry_missing',
				pendingRetry: null,
			})
		);
	}
	return saveConsentPurposes(retry);
}

/**
 * Acknowledge monetization notice only (ads availability).
 * Does not grant personalization or analytics.
 */
export async function acknowledgeMonetizationNotice(): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: 'granted',
		personalization: current.personalization,
		analytics: current.analytics,
	});
}

/**
 * CONSENT_REQUIRED first-run: notice is on-screen, so availability may be
 * recorded together with explicit personalization + analytics choices.
 */
export async function completeConsentRequiredChoices(input: {
	personalization: PurposeDecision;
	analytics: PurposeDecision;
}): Promise<ConsentSnapshot> {
	return saveConsentPurposes({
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

/**
 * Grant or deny personalization without inventing an ads availability grant
 * and without an ads kill switch.
 */
export async function setPersonalizationDecision(
	personalization: PurposeDecision
): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: current.ads,
		personalization,
		analytics: current.analytics,
	});
}

/**
 * Withdraw optional personalization + analytics.
 * Does not invent ads='granted' when notice was never acknowledged.
 */
export async function withdrawOptionalConsent(): Promise<ConsentSnapshot> {
	const current = snapshot?.state ?? readPersistedPrivacyConsent();
	return saveConsentPurposes({
		ads: current.ads,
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

/**
 * Shared consent vocabulary for Вязальня.
 *
 * Purposes stay independent:
 * - ads availability (monetization notice ack) ≠ personalization
 * - personalization maps to Yandex MobileAds.setUserConsent
 * - analytics maps to AppMetrica activation
 */

/** Explicit purpose choice after the user acts. */
export type PurposeDecision = 'granted' | 'denied';

/** Disk / restore health for the consent blob. */
export type ConsentStorageStatus =
	| 'ok'
	| 'unavailable'
	| 'corrupt'
	| 'untrusted';

/**
 * Bump when the persisted JSON shape is incompatible
 * (forces a full re-consent).
 */
export const CONSENT_SCHEMA_VERSION = 1;

/**
 * Bump when legal / policy copy materially changes and users must re-confirm.
 * Independent of schema version.
 *
 * v1 — G2.5.2 initial foundation.
 * v2 — G2.5.4: notice ≠ personalization/analytics; setUserConsent only on
 *      personalization grant; STANDARD shows independent purpose controls.
 */
export const CONSENT_POLICY_VERSION = 2;

/**
 * Durable consent record.
 *
 * `ads` means advertising *availability* after a monetization notice
 * (or an explicit availability decision). It is NOT personalization consent.
 * `personalization` alone drives setUserConsent under Option F modes that
 * require an explicit personalization grant.
 */
export type PersistedPrivacyConsent = {
	schemaVersion: number;
	policyVersion: number;
	/** Advertising availability / monetization notice ack. */
	ads: PurposeDecision | null;
	/** Yandex personalization / personal-data processing for ads. */
	personalization: PurposeDecision | null;
	/** AppMetrica application analytics. */
	analytics: PurposeDecision | null;
	updatedAtIso: string | null;
	storageStatus: ConsentStorageStatus;
};

/** In-memory snapshot used by UI and bootstrap. */
export type ConsentRuntimeState = {
	ads: PurposeDecision | null;
	personalization: PurposeDecision | null;
	analytics: PurposeDecision | null;
	storageStatus: ConsentStorageStatus;
	updatedAtIso: string | null;
	ready: boolean;
};

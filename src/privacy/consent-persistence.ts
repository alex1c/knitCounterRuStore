/**
 * Durable first-party consent persistence in app_settings.
 * Consent keys are stripped on backup restore (same family as monetization.*).
 */

import type { SettingsRepository } from '@/repositories/SettingsRepository';

import {
	CONSENT_POLICY_VERSION,
	CONSENT_SCHEMA_VERSION,
	type ConsentStorageStatus,
	type PersistedPrivacyConsent,
	type PurposeDecision,
} from './consent-types';

/** Single JSON blob key for privacy consent. */
export const PRIVACY_CONSENT_SETTING_KEY = 'privacy.consent.v1';

const EMPTY: PersistedPrivacyConsent = {
	schemaVersion: CONSENT_SCHEMA_VERSION,
	policyVersion: CONSENT_POLICY_VERSION,
	ads: null,
	personalization: null,
	analytics: null,
	updatedAtIso: null,
	storageStatus: 'ok',
};

let settings: SettingsRepository | null = null;

/** Bind settings repository once DB is ready. */
export function bindConsentSettings(repo: SettingsRepository): void {
	settings = repo;
}

/** Test helper — clear the bound repository. */
export function __resetConsentSettingsForTests(): void {
	settings = null;
}

/** True when a settings key belongs to privacy consent (exclude from backup). */
export function isPrivacyConsentSettingsKey(key: string): boolean {
	return key.startsWith('privacy.consent.');
}

function parsePurpose(raw: unknown): PurposeDecision | null {
	if (raw === 'granted' || raw === 'denied') {
		return raw;
	}
	return null;
}

/**
 * Returns true when a disk record may be restored into runtime gates.
 * Corrupt / outdated / wrong-version blobs fail closed (treat as pending).
 */
export function isPersistedConsentValidForRestore(
	value: PersistedPrivacyConsent
): boolean {
	if (value.storageStatus !== 'ok') {
		return false;
	}
	if (value.schemaVersion !== CONSENT_SCHEMA_VERSION) {
		return false;
	}
	if (value.policyVersion !== CONSENT_POLICY_VERSION) {
		return false;
	}
	return true;
}

function coerceRecord(raw: unknown): PersistedPrivacyConsent {
	if (raw == null || typeof raw !== 'object') {
		return { ...EMPTY, storageStatus: 'corrupt' };
	}
	const obj = raw as Record<string, unknown>;
	const schemaVersion =
		typeof obj.schemaVersion === 'number' ? obj.schemaVersion : -1;
	const policyVersion =
		typeof obj.policyVersion === 'number' ? obj.policyVersion : -1;
	const status: ConsentStorageStatus =
		obj.storageStatus === 'ok' ||
		obj.storageStatus === 'unavailable' ||
		obj.storageStatus === 'corrupt' ||
		obj.storageStatus === 'untrusted'
			? obj.storageStatus
			: 'ok';

	return {
		schemaVersion,
		policyVersion,
		ads: parsePurpose(obj.ads),
		personalization: parsePurpose(obj.personalization),
		analytics: parsePurpose(obj.analytics),
		updatedAtIso:
			typeof obj.updatedAtIso === 'string' ? obj.updatedAtIso : null,
		storageStatus: status,
	};
}

/** Read consent from settings. Missing → empty pending record. */
export function readPersistedPrivacyConsent(): PersistedPrivacyConsent {
	if (!settings) {
		return { ...EMPTY, storageStatus: 'unavailable' };
	}
	try {
		const row = settings.getSetting(PRIVACY_CONSENT_SETTING_KEY);
		if (!row?.value) {
			return { ...EMPTY };
		}
		const parsed = coerceRecord(JSON.parse(row.value) as unknown);
		if (!isPersistedConsentValidForRestore(parsed)) {
			return {
				...EMPTY,
				storageStatus:
					parsed.storageStatus === 'ok' ? 'untrusted' : parsed.storageStatus,
			};
		}
		return parsed;
	} catch {
		return { ...EMPTY, storageStatus: 'corrupt' };
	}
}

/**
 * Persist consent decisions. Returns the written record.
 * Throws only when settings are unbound (caller should fail closed).
 */
export function writePersistedPrivacyConsent(input: {
	ads: PurposeDecision | null;
	personalization: PurposeDecision | null;
	analytics: PurposeDecision | null;
}): PersistedPrivacyConsent {
	if (!settings) {
		throw new Error('Consent settings not bound');
	}
	const record: PersistedPrivacyConsent = {
		schemaVersion: CONSENT_SCHEMA_VERSION,
		policyVersion: CONSENT_POLICY_VERSION,
		ads: input.ads,
		personalization: input.personalization,
		analytics: input.analytics,
		updatedAtIso: new Date().toISOString(),
		storageStatus: 'ok',
	};
	settings.setSetting(PRIVACY_CONSENT_SETTING_KEY, JSON.stringify(record));
	return record;
}

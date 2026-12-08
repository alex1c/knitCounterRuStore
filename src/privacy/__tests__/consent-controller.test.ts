/**
 * Consent persistence, notice bypass, independent purposes, withdraw races.
 */

import {
	__resetConsentSettingsForTests,
	bindConsentSettings,
	isPrivacyConsentSettingsKey,
	PRIVACY_CONSENT_SETTING_KEY,
	readPersistedPrivacyConsent,
	writePersistedPrivacyConsent,
} from '../consent-persistence';
import {
	__resetConsentControllerForTests,
	acknowledgeMonetizationNotice,
	bootstrapConsent,
	completeConsentRequiredChoices,
	getConsentSnapshot,
	retryConsentPersist,
	setAnalyticsDecision,
	setPersonalizationDecision,
	withdrawOptionalConsent,
} from '../consent-controller';
import {
	getLastAppliedYandexUserConsentForTests,
	resetSdkConsentBridgeForTests,
} from '../sdk-consent-bridge';
import {
	__resetYandexAdsCacheForTests,
	__setYandexAdsModuleForTests,
} from '@/monetization/ads/yandexAdsNative';
import {
	setActiveAppVariantForTests,
	setActiveStoreIdForTests,
} from '@/config/active-store';
import {
	isAnalyticsTransmissionEnabledForTests,
	resetAnalyticsForTests,
} from '@/services/AnalyticsService';
import type { SettingsRepository } from '@/repositories/SettingsRepository';

function memorySettings(options?: {
	failWrites?: boolean;
}): SettingsRepository & { store: Map<string, string> } {
	const map = new Map<string, string>();
	return {
		store: map,
		getSetting(key: string) {
			const value = map.get(key);
			return value == null
				? null
				: { key, value, updatedAt: new Date().toISOString() };
		},
		listSettings() {
			return [...map.entries()].map(([key, value]) => ({
				key,
				value,
				updatedAt: new Date().toISOString(),
			}));
		},
		setSetting(key: string, value: string) {
			if (options?.failWrites) {
				throw new Error('disk_full');
			}
			map.set(key, value);
			return { key, value, updatedAt: new Date().toISOString() };
		},
		deleteSetting(key: string) {
			map.delete(key);
		},
	} as unknown as SettingsRepository & { store: Map<string, string> };
}

describe('consent controller (G2.5.4)', () => {
	const setUserConsent = jest.fn();
	const setLocationConsent = jest.fn();

	beforeEach(() => {
		process.env.NODE_ENV = 'test';
		delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		__resetYandexAdsCacheForTests();
		resetAnalyticsForTests();
		setActiveAppVariantForTests('production');
		setActiveStoreIdForTests('rustore');
		setUserConsent.mockClear();
		setLocationConsent.mockClear();
		__setYandexAdsModuleForTests({
			MobileAds: {
				initialize: jest.fn(async () => undefined),
				enableLogging: jest.fn(),
				enableDebugErrorIndicator: jest.fn(),
				setUserConsent,
				setLocationConsent,
				setAgeRestrictedUser: jest.fn(),
			},
			BannerView: (() => null) as never,
			BannerAdSize: { stickySize: jest.fn(async () => ({})) },
			InterstitialAdLoader: {
				create: jest.fn(async () => ({
					loadAd: jest.fn(async () => ({ show: jest.fn() })),
				})),
			},
		});
	});

	afterEach(() => {
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		__resetYandexAdsCacheForTests();
		__setYandexAdsModuleForTests(undefined);
		resetAnalyticsForTests();
		setActiveStoreIdForTests(null);
		setActiveAppVariantForTests(undefined);
	});

	it('bootstraps pending STANDARD notice and fails closed on personalization', () => {
		const settings = memorySettings();
		const snap = bootstrapConsent(settings);
		expect(snap.pending).toBe(true);
		expect(snap.adsAllowed).toBe(false);
		expect(setLocationConsent).toHaveBeenCalledWith(false);
		expect(setUserConsent).toHaveBeenCalledWith(false);
		expect(getLastAppliedYandexUserConsentForTests()).toBe(false);
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(false);
	});

	it('notice Continue grants ads availability only (no personalization / analytics)', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await acknowledgeMonetizationNotice();
		expect(next.pending).toBe(false);
		expect(next.state.ads).toBe('granted');
		expect(next.state.personalization).toBeNull();
		expect(next.state.analytics).toBeNull();
		expect(next.yandexUserConsent).toBe(false);
		expect(next.adsAllowed).toBe(true);
		expect(next.analyticsAllowed).toBe(false);
		expect(next.requirement.regional.showPersonalizationControl).toBe(true);
		expect(next.requirement.regional.showAnalyticsToggle).toBe(true);
	});

	it('does not invent ads=granted when changing personalization without notice', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await setPersonalizationDecision('granted');
		expect(next.state.ads).toBeNull();
		expect(next.state.personalization).toBe('granted');
		expect(next.adsAllowed).toBe(false);
		expect(next.yandexUserConsent).toBe(true);
	});

	it('withdraw does not invent ads=granted without prior notice', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await withdrawOptionalConsent();
		expect(next.state.ads).toBeNull();
		expect(next.state.personalization).toBe('denied');
		expect(next.state.analytics).toBe('denied');
	});

	it('keeps ads available after personalization refuse once notice exists', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice();
		const next = await setPersonalizationDecision('denied');
		expect(next.state.ads).toBe('granted');
		expect(next.adsAllowed).toBe(true);
		expect(next.yandexUserConsent).toBe(false);
	});

	it('analytics decision is independent of ads availability', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice();
		const granted = await setAnalyticsDecision('granted');
		expect(granted.analyticsAllowed).toBe(true);
		expect(granted.adsAllowed).toBe(true);
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(true);
		const denied = await setAnalyticsDecision('denied');
		expect(denied.analyticsAllowed).toBe(false);
		expect(denied.adsAllowed).toBe(true);
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(false);
	});

	it('opens Play ads after notice while analytics stays pending', async () => {
		setActiveStoreIdForTests('googleplay');
		process.env.EXPO_PUBLIC_FORCE_CONSENT_UI = '1';
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await acknowledgeMonetizationNotice();
		expect(next.state.ads).toBe('granted');
		expect(next.adsAllowed).toBe(true);
		expect(next.analyticsAllowed).toBe(false);
		expect(next.yandexUserConsent).toBe(false);
		delete process.env.EXPO_PUBLIC_FORCE_CONSENT_UI;
	});

	it('CONSENT_REQUIRED refuse keeps Play serve-after-refuse with NPA', async () => {
		process.env.EXPO_PUBLIC_PRIVACY_REGION = 'EEA';
		setActiveStoreIdForTests('googleplay');
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await completeConsentRequiredChoices({
			personalization: 'denied',
			analytics: 'denied',
		});
		expect(next.state.personalization).toBe('denied');
		expect(next.state.ads).toBe('granted');
		expect(next.yandexUserConsent).toBe(false);
		expect(
			next.requirement.regional.serveAdsWhenPersonalizationDenied
		).toBe(true);
		expect(next.adsAllowed).toBe(true);
		expect(next.analyticsAllowed).toBe(false);
	});

	it('surfaces persistence errors and retries successfully', async () => {
		const failing = memorySettings({ failWrites: true });
		bootstrapConsent(failing);
		const failed = await acknowledgeMonetizationNotice();
		expect(failed.persistError).toBe('disk_full');
		expect(failed.pendingRetry?.ads).toBe('granted');
		expect(failed.state.ads).toBeNull();

		// Swap to a working repository and retry.
		const working = memorySettings();
		bindConsentSettings(working);
		const ok = await retryConsentPersist();
		expect(ok.persistError).toBeNull();
		expect(ok.state.ads).toBe('granted');
		expect(working.store.has(PRIVACY_CONSENT_SETTING_KEY)).toBe(true);
	});

	it('marks privacy.consent keys for backup exclusion', () => {
		expect(isPrivacyConsentSettingsKey('privacy.consent.v1')).toBe(true);
		expect(isPrivacyConsentSettingsKey('monetization.app_session_count')).toBe(
			false
		);
	});

	it('restores durable decisions on cold start', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice();
		await setPersonalizationDecision('granted');
		await setAnalyticsDecision('granted');
		__resetConsentControllerForTests();
		resetSdkConsentBridgeForTests();
		resetAnalyticsForTests();
		const restored = bootstrapConsent(settings);
		expect(restored.pending).toBe(false);
		expect(restored.state.ads).toBe('granted');
		expect(restored.state.personalization).toBe('granted');
		expect(restored.yandexUserConsent).toBe(true);
		expect(getConsentSnapshot()?.state.analytics).toBe('granted');
		expect(readPersistedPrivacyConsent().ads).toBe('granted');
	});

	it('treats policy version mismatch as untrusted pending', () => {
		const settings = memorySettings();
		bindConsentSettings(settings);
		writePersistedPrivacyConsent({
			ads: 'granted',
			personalization: 'granted',
			analytics: 'granted',
		});
		// Corrupt policy version on disk.
		const raw = JSON.parse(
			settings.store.get(PRIVACY_CONSENT_SETTING_KEY) as string
		) as Record<string, unknown>;
		raw.policyVersion = 1;
		settings.store.set(PRIVACY_CONSENT_SETTING_KEY, JSON.stringify(raw));
		const snap = bootstrapConsent(settings);
		expect(snap.state.storageStatus).toBe('untrusted');
		expect(snap.pending).toBe(true);
		expect(snap.adsAllowed).toBe(false);
	});
});

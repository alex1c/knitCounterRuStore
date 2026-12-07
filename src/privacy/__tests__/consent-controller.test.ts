/**
 * Consent persistence, withdrawal races, and independence of purposes.
 */

import {
	__resetConsentSettingsForTests,
	bindConsentSettings,
	isPrivacyConsentSettingsKey,
	readPersistedPrivacyConsent,
} from '../consent-persistence';
import {
	__resetConsentControllerForTests,
	acknowledgeMonetizationNotice,
	bootstrapConsent,
	completeConsentRequiredChoices,
	getConsentSnapshot,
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
import type { SettingsRepository } from '@/repositories/SettingsRepository';

function memorySettings(): SettingsRepository {
	const map = new Map<string, string>();
	return {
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
			map.set(key, value);
			return { key, value, updatedAt: new Date().toISOString() };
		},
		deleteSetting(key: string) {
			map.delete(key);
		},
	} as unknown as SettingsRepository;
}

describe('consent controller (G2.5.2)', () => {
	const setUserConsent = jest.fn();
	const setLocationConsent = jest.fn();

	beforeEach(() => {
		process.env.NODE_ENV = 'test';
		delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		__resetYandexAdsCacheForTests();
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
	});

	it('STANDARD notice grants availability + recommended analytics without personalization purpose claim', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await acknowledgeMonetizationNotice({ grantAnalytics: true });
		expect(next.pending).toBe(false);
		expect(next.state.ads).toBe('granted');
		expect(next.state.personalization).toBeNull();
		expect(next.state.analytics).toBe('granted');
		expect(next.yandexUserConsent).toBe(true);
		expect(next.adsAllowed).toBe(true);
		expect(next.analyticsAllowed).toBe(true);
	});

	it('keeps Play ads/analytics closed even after notice', async () => {
		setActiveStoreIdForTests('googleplay');
		process.env.EXPO_PUBLIC_FORCE_CONSENT_UI = '1';
		const settings = memorySettings();
		bootstrapConsent(settings);
		const next = await acknowledgeMonetizationNotice({ grantAnalytics: true });
		expect(next.state.ads).toBe('granted');
		expect(next.adsAllowed).toBe(false);
		expect(next.analyticsAllowed).toBe(false);
		delete process.env.EXPO_PUBLIC_FORCE_CONSENT_UI;
	});

	it('CONSENT_REQUIRED refuse keeps availability and sets userConsent false', async () => {
		process.env.EXPO_PUBLIC_PRIVACY_REGION = 'EEA';
		setActiveStoreIdForTests('googleplay');
		const settings = memorySettings();
		bindConsentSettings(settings);
		// Pretend Play ads were enabled only for policy math; store gate still false.
		bootstrapConsent(settings);
		const next = await completeConsentRequiredChoices({
			personalization: 'denied',
			analytics: 'denied',
		});
		expect(next.state.personalization).toBe('denied');
		expect(next.yandexUserConsent).toBe(false);
		expect(
			next.requirement.regional.serveAdsWhenPersonalizationDenied
		).toBe(true);
		// Policy would allow serving, but Play store gate keeps adsAllowed false.
		expect(next.adsAllowed).toBe(false);
	});

	it('withdraws personalization immediately and leaves ads availability', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice({ grantAnalytics: true });
		setUserConsent.mockClear();
		const next = await setPersonalizationDecision('denied');
		expect(next.yandexUserConsent).toBe(false);
		expect(next.state.ads).toBe('granted');
		expect(setUserConsent).toHaveBeenCalledWith(false);
	});

	it('analytics decision is independent of ads availability', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice({ grantAnalytics: true });
		const denied = await setAnalyticsDecision('denied');
		expect(denied.analyticsAllowed).toBe(false);
		expect(denied.adsAllowed).toBe(true);
		const granted = await setAnalyticsDecision('granted');
		expect(granted.analyticsAllowed).toBe(true);
	});

	it('withdrawOptionalConsent denies personalization + analytics', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice({ grantAnalytics: true });
		const next = await withdrawOptionalConsent();
		expect(next.state.personalization).toBe('denied');
		expect(next.state.analytics).toBe('denied');
		expect(next.state.ads).toBe('granted');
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
		await acknowledgeMonetizationNotice({ grantAnalytics: true });
		__resetConsentControllerForTests();
		resetSdkConsentBridgeForTests();
		const restored = bootstrapConsent(settings);
		expect(restored.pending).toBe(false);
		expect(restored.state.ads).toBe('granted');
		expect(restored.yandexUserConsent).toBe(true);
		expect(getConsentSnapshot()?.state.analytics).toBe('granted');
		expect(readPersistedPrivacyConsent().ads).toBe('granted');
	});
});

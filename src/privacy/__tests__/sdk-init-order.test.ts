/**
 * Ensures no Yandex initialize / ad request path runs before consent signals
 * and store gates allow it.
 */

import { MobileAds } from 'yandex-mobile-ads';

import {
	setActiveAppVariantForTests,
	setActiveStoreIdForTests,
} from '@/config/active-store';
import {
	__resetYandexAdsCacheForTests,
	initializeYandexAds,
} from '@/monetization/ads/yandexAdsNative';
import {
	__resetConsentControllerForTests,
	acknowledgeMonetizationNotice,
	bootstrapConsent,
} from '../consent-controller';
import { __resetConsentSettingsForTests } from '../consent-persistence';
import { resetSdkConsentBridgeForTests } from '../sdk-consent-bridge';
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
			return [];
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

describe('SDK init order (G2.5.2)', () => {
	beforeEach(() => {
		process.env.NODE_ENV = 'test';
		delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		__resetYandexAdsCacheForTests();
		setActiveAppVariantForTests('production');
		jest.clearAllMocks();
	});

	afterEach(() => {
		setActiveStoreIdForTests(null);
		setActiveAppVariantForTests(undefined);
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		__resetYandexAdsCacheForTests();
	});

	it('does not initialize on Play even with mayInitialize true', async () => {
		setActiveStoreIdForTests('googleplay');
		await expect(
			initializeYandexAds({ userConsent: true, mayInitialize: true })
		).resolves.toBe(false);
		expect(MobileAds.initialize).not.toHaveBeenCalled();
		expect(MobileAds.setUserConsent).not.toHaveBeenCalled();
	});

	it('does not initialize on RuStore while mayInitialize is false', async () => {
		setActiveStoreIdForTests('rustore');
		await expect(
			initializeYandexAds({ userConsent: false, mayInitialize: false })
		).resolves.toBe(false);
		expect(MobileAds.initialize).not.toHaveBeenCalled();
	});

	it('applies consent before initialize on RuStore after notice', async () => {
		setActiveStoreIdForTests('rustore');
		const settings = memorySettings();
		bootstrapConsent(settings);
		const snap = await acknowledgeMonetizationNotice({ grantAnalytics: true });
		jest.clearAllMocks();
		await expect(
			initializeYandexAds({
				userConsent: snap.yandexUserConsent,
				mayInitialize: snap.adsAllowed,
			})
		).resolves.toBe(true);
		expect(MobileAds.setUserConsent).toHaveBeenCalledWith(true);
		expect(MobileAds.setLocationConsent).toHaveBeenCalledWith(false);
		expect(MobileAds.initialize).toHaveBeenCalled();
		const consentOrder = (MobileAds.setUserConsent as jest.Mock).mock
			.invocationCallOrder[0];
		const locationOrder = (MobileAds.setLocationConsent as jest.Mock).mock
			.invocationCallOrder[0];
		const initOrder = (MobileAds.initialize as jest.Mock).mock
			.invocationCallOrder[0];
		expect(consentOrder).toBeLessThan(initOrder);
		expect(locationOrder).toBeLessThan(initOrder);
	});
});

/**
 * Native AppMetrica transmission follows analytics purpose grant/withdraw.
 */

import AppMetrica from '@appmetrica/react-native-analytics';

import {
	setActiveAppVariantForTests,
	setActiveStoreIdForTests,
} from '@/config/active-store';
import {
	__resetConsentControllerForTests,
	acknowledgeMonetizationNotice,
	bootstrapConsent,
	setAnalyticsDecision,
} from '@/privacy/consent-controller';
import { __resetConsentSettingsForTests } from '@/privacy/consent-persistence';
import { resetSdkConsentBridgeForTests } from '@/privacy/sdk-consent-bridge';
import {
	Analytics,
	isAnalyticsTransmissionEnabledForTests,
	resetAnalyticsForTests,
	setAnalyticsTransmissionEnabled,
} from '@/services/AnalyticsService';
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

describe('AppMetrica analytics consent (G2.5.4)', () => {
	beforeEach(() => {
		process.env.NODE_ENV = 'test';
		resetAnalyticsForTests();
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		setActiveAppVariantForTests('production');
		setActiveStoreIdForTests('rustore');
		jest.clearAllMocks();
	});

	afterEach(() => {
		resetAnalyticsForTests();
		__resetConsentControllerForTests();
		__resetConsentSettingsForTests();
		resetSdkConsentBridgeForTests();
		setActiveStoreIdForTests(null);
		setActiveAppVariantForTests(undefined);
	});

	it('does not activate or send while analytics purpose is pending', () => {
		bootstrapConsent(memorySettings());
		Analytics.appOpen();
		Analytics.projectCreated();
		expect(AppMetrica.activate).not.toHaveBeenCalled();
		expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(false);
	});

	it('enables transmission on grant and disables on withdraw', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice();
		await setAnalyticsDecision('granted');
		expect(AppMetrica.activate).toHaveBeenCalled();
		expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(true);
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(true);

		jest.clearAllMocks();
		await setAnalyticsDecision('denied');
		expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(false);
		expect(AppMetrica.pauseSession).toHaveBeenCalled();
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(false);

		Analytics.projectCreated();
		expect(AppMetrica.reportEvent).not.toHaveBeenCalled();
	});

	it('resumes transmission on re-grant after withdraw', async () => {
		const settings = memorySettings();
		bootstrapConsent(settings);
		await acknowledgeMonetizationNotice();
		await setAnalyticsDecision('granted');
		await setAnalyticsDecision('denied');
		jest.clearAllMocks();
		await setAnalyticsDecision('granted');
		expect(AppMetrica.setDataSendingEnabled).toHaveBeenCalledWith(true);
		expect(AppMetrica.resumeSession).toHaveBeenCalled();
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(true);
		Analytics.projectCreated();
		expect(AppMetrica.reportEvent).toHaveBeenCalledWith(
			'project_created',
			undefined
		);
	});

	it('dedupes app_open within one process', () => {
		setAnalyticsTransmissionEnabled(true);
		Analytics.appOpen();
		Analytics.appOpen();
		const opens = (AppMetrica.reportEvent as jest.Mock).mock.calls.filter(
			(call) => call[0] === 'app_open'
		);
		expect(opens).toHaveLength(1);
	});

	it('enables transmission on Play after store gate flip', () => {
		setActiveStoreIdForTests('googleplay');
		setAnalyticsTransmissionEnabled(true);
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(true);
		expect(AppMetrica.activate).toHaveBeenCalled();
	});

	it('never enables transmission on QA variant', () => {
		setActiveStoreIdForTests('googleplay');
		setActiveAppVariantForTests('qa');
		setAnalyticsTransmissionEnabled(true);
		expect(isAnalyticsTransmissionEnabledForTests()).toBe(false);
		expect(AppMetrica.activate).not.toHaveBeenCalled();
	});
});

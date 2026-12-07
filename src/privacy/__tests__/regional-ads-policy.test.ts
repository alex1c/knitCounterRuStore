/**
 * Regional ads policy matrix — Option F without Play Billing.
 */

import { resolveRegionalAdsPolicy, resolveYandexUserConsentForPolicy, canServeAdsUnderRegionalPolicy } from '../regional-ads-policy';

describe('regional ads policy (G2.5.2)', () => {
	const prevRegion = process.env.EXPO_PUBLIC_PRIVACY_REGION;

	afterEach(() => {
		if (prevRegion === undefined) {
			delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
		} else {
			process.env.EXPO_PUBLIC_PRIVACY_REGION = prevRegion;
		}
	});

	it('maps RuStore to STANDARD without Billing', () => {
		delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
		const decision = resolveRegionalAdsPolicy({ storeId: 'rustore' });
		expect(decision.effectiveMode).toBe('STANDARD_AD_SUPPORTED');
		expect(decision.region).toBe('RU');
		expect(decision.showAdsAvailabilityToggle).toBe(false);
		expect(decision.defaultYandexUserConsent).toBe(true);
		expect(decision.personalizationRequiresExplicitGrant).toBe(false);
	});

	it('maps Google Play default to UNKNOWN AVAILABILITY_FIRST', () => {
		delete process.env.EXPO_PUBLIC_PRIVACY_REGION;
		const decision = resolveRegionalAdsPolicy({ storeId: 'googleplay' });
		expect(decision.region).toBe('UNKNOWN');
		expect(decision.effectiveMode).toBe('AVAILABILITY_FIRST');
		expect(decision.personalizationRequiresExplicitGrant).toBe(true);
		expect(decision.defaultYandexUserConsent).toBe(false);
		expect(decision.serveAdsWhenPersonalizationDenied).toBe(true);
	});

	it('honors explicit EEA override as CONSENT_REQUIRED', () => {
		const decision = resolveRegionalAdsPolicy({
			storeId: 'googleplay',
			explicitRegion: 'EEA',
		});
		expect(decision.region).toBe('EEA_UK_CH');
		expect(decision.effectiveMode).toBe('CONSENT_REQUIRED');
		expect(decision.adsServingRequiresExplicitGrant).toBe(true);
		expect(decision.serveAdsWhenPersonalizationDenied).toBe(true);
	});

	it('keeps ads available after personalization refuse under Option F', () => {
		const decision = resolveRegionalAdsPolicy({
			storeId: 'googleplay',
			explicitRegion: 'EEA',
		});
		expect(
			canServeAdsUnderRegionalPolicy(decision, 'granted', 'denied')
		).toBe(true);
		expect(
			resolveYandexUserConsentForPolicy(decision, 'granted', 'denied')
		).toBe(false);
	});

	it('does not treat monetization notice as personalization on AVAILABILITY_FIRST', () => {
		const decision = resolveRegionalAdsPolicy({ storeId: 'googleplay' });
		expect(
			canServeAdsUnderRegionalPolicy(decision, 'granted', null)
		).toBe(true);
		expect(
			resolveYandexUserConsentForPolicy(decision, 'granted', null)
		).toBe(false);
	});

	it('applies STANDARD default personalization after notice without claiming personalization grant', () => {
		const decision = resolveRegionalAdsPolicy({ storeId: 'rustore' });
		expect(
			resolveYandexUserConsentForPolicy(decision, 'granted', null)
		).toBe(true);
	});
});

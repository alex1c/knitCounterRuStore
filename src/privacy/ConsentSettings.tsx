/**
 * In-app privacy controls for independent analytics + personalization.
 * Never offers a global “disable all ads” kill switch (Option F).
 */

import { useOptionalI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/theme/tokens';
import {
	getConsentSnapshot,
	setAnalyticsDecision,
	setPersonalizationDecision,
	subscribeConsent,
	withdrawOptionalConsent,
	type ConsentSnapshot,
} from '@/privacy/consent-controller';

/** Privacy-screen consent controls driven by the regional policy engine. */
export function ConsentSettings() {
	useOptionalI18n();
	const [consent, setConsent] = useState<ConsentSnapshot | null>(
		getConsentSnapshot()
	);

	useEffect(() => subscribeConsent(setConsent), []);

	if (!consent?.ready) {
		return null;
	}

	const regional = consent.requirement.regional;
	const personalizationGranted =
		consent.state.personalization === 'granted' ||
		(!regional.personalizationRequiresExplicitGrant &&
			consent.yandexUserConsent &&
			consent.state.personalization !== 'denied');
	const analyticsGranted = consent.state.analytics === 'granted';

	return (
		<View style={styles.block}>
			<Text style={styles.title}>{uiT('consent.settingsTitle')}</Text>
			<Text style={styles.body}>{uiT('consent.adsContinueHint')}</Text>

			{regional.showPersonalizationControl ? (
				<View style={styles.row}>
					<View style={styles.rowText}>
						<Text style={styles.label}>
							{uiT('consent.personalizationToggle')}
						</Text>
						<Text style={styles.hint}>
							{personalizationGranted
								? uiT('consent.allowPersonalization')
								: uiT('consent.denyPersonalization')}
						</Text>
					</View>
					<Button
						title={
							personalizationGranted
								? uiT('consent.denyPersonalization')
								: uiT('consent.allowPersonalization')
						}
						variant="secondary"
						onPress={() => {
							void setPersonalizationDecision(
								personalizationGranted ? 'denied' : 'granted'
							);
						}}
					/>
				</View>
			) : null}

			{regional.showAnalyticsToggle ? (
				<View style={styles.row}>
					<View style={styles.rowText}>
						<Text style={styles.label}>{uiT('consent.analyticsToggle')}</Text>
						<Text style={styles.hint}>
							{analyticsGranted
								? uiT('consent.allowAnalytics')
								: uiT('consent.denyAnalytics')}
						</Text>
					</View>
					<Button
						title={
							analyticsGranted
								? uiT('consent.denyAnalytics')
								: uiT('consent.allowAnalytics')
						}
						variant="secondary"
						onPress={() => {
							void setAnalyticsDecision(
								analyticsGranted ? 'denied' : 'granted'
							);
						}}
					/>
				</View>
			) : null}

			<Button
				title={uiT('consent.withdraw')}
				variant="ghost"
				onPress={() => {
					void withdrawOptionalConsent();
				}}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	block: {
		gap: spacing.md,
		marginBottom: spacing.lg,
	},
	title: {
		...typography.subtitle,
		color: colors.text,
	},
	body: {
		...typography.body,
		color: colors.textSecondary,
	},
	row: {
		gap: spacing.sm,
	},
	rowText: {
		gap: spacing.xs,
	},
	label: {
		...typography.body,
		color: colors.text,
		fontWeight: '600',
	},
	hint: {
		...typography.caption,
		color: colors.textMuted,
	},
});

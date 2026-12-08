/**
 * In-app privacy controls for independent analytics + personalization.
 * Never offers a global “disable all ads” kill switch (Option F / G2.5.4).
 */

import { useOptionalI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/theme/tokens';
import {
	getConsentSnapshot,
	retryConsentPersist,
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
	const [busy, setBusy] = useState(false);

	useEffect(() => subscribeConsent(setConsent), []);

	if (!consent?.ready) {
		return null;
	}

	const regional = consent.requirement.regional;
	const personalizationGranted = consent.state.personalization === 'granted';
	const analyticsGranted = consent.state.analytics === 'granted';

	const run = async (action: () => Promise<unknown>) => {
		if (busy) return;
		setBusy(true);
		try {
			await action();
		} finally {
			setBusy(false);
		}
	};

	return (
		<View style={styles.block}>
			<Text style={styles.title}>{uiT('consent.settingsTitle')}</Text>
			<Text style={styles.body}>{uiT('consent.adsContinueHint')}</Text>
			<Text style={styles.hint}>{uiT('consent.noticeControlsHint')}</Text>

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
						disabled={busy}
						onPress={() => {
							void run(() =>
								setPersonalizationDecision(
									personalizationGranted ? 'denied' : 'granted'
								)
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
						disabled={busy}
						onPress={() => {
							void run(() =>
								setAnalyticsDecision(analyticsGranted ? 'denied' : 'granted')
							);
						}}
					/>
				</View>
			) : null}

			<Button
				title={uiT('consent.withdraw')}
				variant="ghost"
				disabled={busy}
				onPress={() => {
					void run(() => withdrawOptionalConsent());
				}}
			/>

			{consent.persistError ? (
				<>
					<Text style={styles.error}>{uiT('consent.persistError')}</Text>
					<Button
						title={uiT('consent.retryPersist')}
						variant="secondary"
						disabled={busy || !consent.pendingRetry}
						onPress={() => {
							void run(() => retryConsentPersist());
						}}
					/>
				</>
			) : null}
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
	error: {
		...typography.caption,
		color: colors.danger,
	},
});

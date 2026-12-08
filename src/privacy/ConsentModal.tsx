/**
 * First-run first-party consent / monetization notice modal (Option F).
 *
 * STANDARD / AVAILABILITY_FIRST: monetization notice Continue = ads availability only.
 * Notice is NOT personalization or analytics consent (G2.5.4).
 * CONSENT_REQUIRED: personalization + analytics choices; refuse keeps ads available.
 */

import { useOptionalI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import {
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import {
	acknowledgeMonetizationNotice,
	completeConsentRequiredChoices,
	retryConsentPersist,
	type ConsentSnapshot,
} from '@/privacy/consent-controller';
import { PUBLISHED_PRIVACY_POLICY_EN_URL, PUBLISHED_PRIVACY_POLICY_URL } from '@/privacy/policy';

type Props = {
	consent: ConsentSnapshot;
};

/** Blocking modal while first-run consent / notice is pending. */
export function ConsentModal({ consent }: Props) {
	const { locale } = useOptionalI18n();
	const [busy, setBusy] = useState(false);
	const [personalization, setPersonalization] = useState<
		'granted' | 'denied' | null
	>(null);
	const [analytics, setAnalytics] = useState<'granted' | 'denied' | null>(
		null
	);

	if (!consent.presentModal) {
		return null;
	}

	const regional = consent.requirement.regional;
	const policyUrl =
		locale === 'ru'
			? PUBLISHED_PRIVACY_POLICY_URL
			: PUBLISHED_PRIVACY_POLICY_EN_URL;

	const openPolicy = () => {
		void Linking.openURL(policyUrl);
	};

	const run = async (action: () => Promise<unknown>) => {
		if (busy) return;
		setBusy(true);
		try {
			await action();
		} finally {
			setBusy(false);
		}
	};

	const isConsentRequired = regional.adsServingRequiresExplicitGrant;

	return (
		<Modal visible transparent animationType="fade" onRequestClose={() => {}}>
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<ScrollView
						contentContainerStyle={styles.scroll}
						keyboardShouldPersistTaps="handled"
					>
						<Text style={styles.title}>{uiT('consent.noticeTitle')}</Text>
						<Text style={styles.body}>{uiT('consent.noticeBody')}</Text>
						<Text style={styles.hint}>{uiT('consent.noticeOnlyHint')}</Text>
						<Pressable onPress={openPolicy} accessibilityRole="link">
							<Text style={styles.link}>{uiT('consent.policyLink')}</Text>
						</Pressable>

						{isConsentRequired ? (
							<>
								<Text style={styles.section}>
									{uiT('consent.personalizationTitle')}
								</Text>
								<Text style={styles.body}>
									{uiT('consent.personalizationBody')}
								</Text>
								<Text style={styles.hint}>{uiT('consent.adsContinueHint')}</Text>
								<View style={styles.row}>
									<ChoiceChip
										label={uiT('consent.allowPersonalization')}
										selected={personalization === 'granted'}
										onPress={() => setPersonalization('granted')}
									/>
									<ChoiceChip
										label={uiT('consent.denyPersonalization')}
										selected={personalization === 'denied'}
										onPress={() => setPersonalization('denied')}
									/>
								</View>

								<Text style={styles.section}>
									{uiT('consent.analyticsTitle')}
								</Text>
								<Text style={styles.body}>{uiT('consent.analyticsBody')}</Text>
								<View style={styles.row}>
									<ChoiceChip
										label={uiT('consent.allowAnalytics')}
										selected={analytics === 'granted'}
										onPress={() => setAnalytics('granted')}
									/>
									<ChoiceChip
										label={uiT('consent.denyAnalytics')}
										selected={analytics === 'denied'}
										onPress={() => setAnalytics('denied')}
									/>
								</View>

								<Button
									title={uiT('consent.saveChoices')}
									disabled={
										busy || personalization == null || analytics == null
									}
									onPress={() => {
										if (personalization == null || analytics == null) return;
										void run(() =>
											completeConsentRequiredChoices({
												personalization,
												analytics,
											})
										);
									}}
								/>
								<Button
									title={uiT('consent.acceptRecommended')}
									variant="secondary"
									disabled={busy}
									onPress={() => {
										void run(() =>
											completeConsentRequiredChoices({
												personalization: 'granted',
												analytics: 'granted',
											})
										);
									}}
								/>
							</>
						) : (
							<>
								<Text style={styles.hint}>
									{uiT('consent.noticeControlsHint')}
								</Text>
								<Button
									title={uiT('consent.noticeContinue')}
									disabled={busy}
									onPress={() => {
										void run(() => acknowledgeMonetizationNotice());
									}}
								/>
							</>
						)}

						{consent.persistError ? (
							<>
								<Text style={styles.error}>{uiT('consent.persistError')}</Text>
								<Button
									title={uiT('consent.retryPersist')}
									variant="secondary"
									disabled={busy}
									onPress={() => {
										void run(() => retryConsentPersist());
									}}
								/>
							</>
						) : null}
					</ScrollView>
				</View>
			</View>
		</Modal>
	);
}

function ChoiceChip({
	label,
	selected,
	onPress,
}: {
	label: string;
	selected: boolean;
	onPress: () => void;
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityState={{ selected }}
			onPress={onPress}
			style={[styles.chip, selected && styles.chipOn]}
		>
			<Text style={[styles.chipText, selected && styles.chipTextOn]}>
				{label}
			</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.45)',
		justifyContent: 'center',
		padding: spacing.lg,
	},
	card: {
		backgroundColor: colors.surface,
		borderRadius: radii.lg,
		maxHeight: '88%',
		overflow: 'hidden',
	},
	scroll: {
		padding: spacing.lg,
		gap: spacing.md,
	},
	title: {
		...typography.title,
		color: colors.text,
	},
	section: {
		...typography.subtitle,
		color: colors.text,
		marginTop: spacing.sm,
	},
	body: {
		...typography.body,
		color: colors.text,
	},
	hint: {
		...typography.caption,
		color: colors.textSecondary,
	},
	error: {
		...typography.caption,
		color: colors.danger,
	},
	link: {
		...typography.body,
		color: colors.primary,
		textDecorationLine: 'underline',
	},
	row: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: spacing.sm,
	},
	chip: {
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: radii.md,
		paddingHorizontal: spacing.md,
		paddingVertical: spacing.sm,
		minHeight: 44,
		justifyContent: 'center',
	},
	chipOn: {
		borderColor: colors.primary,
		backgroundColor: colors.primarySoft,
	},
	chipText: {
		...typography.body,
		color: colors.text,
	},
	chipTextOn: {
		color: colors.primary,
		fontWeight: '600',
	},
});

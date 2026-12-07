/**
 * Single offline guide section screen.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { Stack, useLocalSearchParams } from 'expo-router'
import React, { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/ui/Screen'
import { GuideBlocks } from '@/guide/GuideBlocks'
import { getGuideSection } from '@/guide/sections'
import { noteGuideSectionOpened } from '@/services/UsageAnalytics'
import { colors, spacing, typography } from '@/theme/tokens'

export default function GuideSectionScreen() {
  useOptionalI18n();
	const params = useLocalSearchParams<{ sectionId?: string | string[] }>()
	const rawId = Array.isArray(params.sectionId)
		? params.sectionId[0]
		: params.sectionId
	const section = rawId ? getGuideSection(rawId) : undefined

	useEffect(() => {
		if (section) {
			noteGuideSectionOpened()
		}
	}, [section])

	if (!section) {
		return (
			<Screen scroll>
				<Stack.Screen options={{ title: uiT('m0585') }} />
				<Text style={styles.title}>{uiT('m0586')}</Text>
				<Text style={styles.body}>
		{uiT('m0098')}</Text>
			</Screen>
		)
	}

	return (
		<Screen scroll>
			<Stack.Screen options={{ title: section.title }} />
			<View style={styles.content}>
				<Text style={styles.title}>{section.heading}</Text>
				<GuideBlocks blocks={section.blocks} />
			</View>
		</Screen>
	)
}

const styles = StyleSheet.create({
	content: {
		paddingBottom: spacing.xl,
		gap: spacing.md,
	},
	title: {
		...typography.title,
		color: colors.text,
	},
	body: {
		...typography.body,
		color: colors.textSecondary,
		lineHeight: 26,
	},
})

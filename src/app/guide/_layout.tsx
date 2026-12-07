/**
 * Stack navigation for the offline user guide.
 */

import { useI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import { Stack } from 'expo-router'

export default function GuideLayout() {
	useI18n()
	return (
		<Stack>
			<Stack.Screen
				name="index"
				options={{ title: uiT('m0262') }}
			/>
			<Stack.Screen
				name="[sectionId]"
				options={{ title: uiT('m0585') }}
			/>
		</Stack>
	)
}

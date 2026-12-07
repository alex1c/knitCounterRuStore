/**
 * Locale preference persistence in existing app_settings.
 * Schema stays at version 6; this is a new key only.
 */

import type { SettingsRepository } from '@/repositories/SettingsRepository'

import {
	normalizeLocalePreference,
	type LocalePreference,
} from './locale'

export const LOCALE_SETTING_KEY = 'ui.locale'

/** Reads the stored locale preference. Missing key means follow system. */
export function readLocalePreference (
	settings: SettingsRepository | null
): LocalePreference {
	if (!settings) {
		return 'system'
	}
	try {
		return normalizeLocalePreference(
			settings.getSetting(LOCALE_SETTING_KEY)?.value
		)
	} catch {
		return 'system'
	}
}

/** Writes the locale preference without touching other settings or user data. */
export function writeLocalePreference (
	settings: SettingsRepository,
	preference: LocalePreference
): void {
	settings.setSetting(LOCALE_SETTING_KEY, preference)
}

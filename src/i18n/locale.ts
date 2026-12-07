/**
 * Locale preference and resolved language types for Knit Counter i18n.
 * Mirrored from bloodPressureDiaryRuStore / shiftCalendarRuStore.
 * UI language must never drive ads, privacy jurisdiction, or store identity.
 */

/** User preference stored in app_settings (manual override or follow system). */
export type LocalePreference = 'system' | 'ru' | 'en'

/** Concrete UI language after resolving system + preference. */
export type AppLocale = 'ru' | 'en'

export const LOCALE_PREFERENCES: readonly LocalePreference[] = [
	'system',
	'ru',
	'en',
] as const

export const APP_LOCALES: readonly AppLocale[] = ['ru', 'en'] as const

/** Native endonyms for the language selector (not translated via catalogs). */
export const LOCALE_NATIVE_NAMES: Record<LocalePreference, string> = {
	system: 'System',
	ru: 'Русский',
	en: 'English',
}

export function isLocalePreference (
	value: string
): value is LocalePreference {
	return (LOCALE_PREFERENCES as readonly string[]).includes(value)
}

export function isAppLocale (value: string): value is AppLocale {
	return (APP_LOCALES as readonly string[]).includes(value)
}

/**
 * Store-specific fallback when the system language is unsupported or unknown.
 * Google Play uses English; RuStore keeps Russian. Language is not a country.
 */
export function fallbackLocaleForStore (
	storeId: 'rustore' | 'googleplay' | string | null | undefined
): AppLocale {
	return storeId === 'googleplay' ? 'en' : 'ru'
}

/** Maps BCP-47 / OS language tags onto a supported AppLocale. */
export function mapSystemLanguageTag (
	tag: string | null | undefined,
	fallback: AppLocale
): AppLocale {
	if (!tag) {
		return fallback
	}
	const primary = tag.trim().toLowerCase().split(/[-_]/)[0] ?? ''
	if (primary === 'ru') {
		return 'ru'
	}
	if (primary === 'en') {
		return 'en'
	}
	return fallback
}

/**
 * Resolves stored preference against the current system language tag.
 * Explicit locale always wins; system falls through to mapSystemLanguageTag.
 */
export function resolveAppLocale (
	preference: LocalePreference,
	systemLanguageTag: string | null | undefined,
	fallback: AppLocale
): AppLocale {
	if (preference !== 'system') {
		return preference
	}
	return mapSystemLanguageTag(systemLanguageTag, fallback)
}

/** Intl locale tag for date/number formatting. */
export function toIntlLocale (locale: AppLocale): string {
	return locale === 'en' ? 'en-US' : 'ru-RU'
}

/**
 * Normalizes stored locale preference values.
 * Unknown values fall back to system.
 */
export function normalizeLocalePreference (
	raw: string | null | undefined
): LocalePreference {
	if (raw == null || raw === '') {
		return 'system'
	}
	if (isLocalePreference(raw)) {
		return raw
	}
	return 'system'
}

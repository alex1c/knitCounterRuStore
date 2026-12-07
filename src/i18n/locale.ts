/**
 * Locale preference and resolved language types for Knit Counter i18n.
 * Mirrored from bloodPressureDiaryRuStore / shiftCalendarRuStore.
 * UI language must never drive ads, privacy jurisdiction, or store identity.
 */

/** User preference stored in app_settings (manual override or follow system). */
export type LocalePreference =
	| 'system'
	| 'ru'
	| 'en'
	| 'de'
	| 'fr'
	| 'es'
	| 'pt-BR'
	| 'it'
	| 'pl'
	| 'tr'
	| 'ja'

/** Concrete UI language after resolving system + preference. */
export type AppLocale = Exclude<LocalePreference, 'system'>

export const LOCALE_PREFERENCES: readonly LocalePreference[] = [
	'system',
	'ru',
	'en',
	'de',
	'fr',
	'es',
	'pt-BR',
	'it',
	'pl',
	'tr',
	'ja',
] as const

export const APP_LOCALES: readonly AppLocale[] = [
	'ru',
	'en',
	'de',
	'fr',
	'es',
	'pt-BR',
	'it',
	'pl',
	'tr',
	'ja',
] as const

/** Native endonyms for the language selector (not translated via catalogs). */
export const LOCALE_NATIVE_NAMES: Record<LocalePreference, string> = {
	system: 'System',
	ru: 'Русский',
	en: 'English',
	de: 'Deutsch',
	fr: 'Français',
	es: 'Español',
	'pt-BR': 'Português (Brasil)',
	it: 'Italiano',
	pl: 'Polski',
	tr: 'Türkçe',
	ja: '日本語',
}

const PRIMARY_TO_LOCALE: Record<string, AppLocale> = {
	ru: 'ru',
	en: 'en',
	de: 'de',
	fr: 'fr',
	es: 'es',
	pt: 'pt-BR',
	it: 'it',
	pl: 'pl',
	tr: 'tr',
	ja: 'ja',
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

/**
 * Maps BCP-47 / OS language tags onto a supported AppLocale.
 * Regional variants such as de-AT, fr-CA, es-MX, pt-PT, and ja-JP
 * resolve to the matching catalog. Unsupported tags use the store fallback.
 */
export function mapSystemLanguageTag (
	tag: string | null | undefined,
	fallback: AppLocale
): AppLocale {
	if (!tag) {
		return fallback
	}
	const normalized = tag.trim().toLowerCase().replace(/_/g, '-')
	if (normalized === 'pt' || normalized.startsWith('pt-')) {
		return 'pt-BR'
	}
	const primary = normalized.split('-')[0] ?? ''
	return PRIMARY_TO_LOCALE[primary] ?? fallback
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

const INTL_LOCALES: Record<AppLocale, string> = {
	ru: 'ru-RU',
	en: 'en-US',
	de: 'de-DE',
	fr: 'fr-FR',
	es: 'es-ES',
	'pt-BR': 'pt-BR',
	it: 'it-IT',
	pl: 'pl-PL',
	tr: 'tr-TR',
	ja: 'ja-JP',
}

/** Intl locale tag for date/number formatting. */
export function toIntlLocale (locale: AppLocale): string {
	return INTL_LOCALES[locale] ?? 'en-US'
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
	// Accept stored pt / pt-PT as the Brazilian Portuguese catalog.
	if (raw === 'pt' || raw === 'pt-PT') {
		return 'pt-BR'
	}
	return 'system'
}

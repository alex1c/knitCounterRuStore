/**
 * Message lookup with `{param}` interpolation.
 * Fallback chain: locale catalog → English → Russian → raw key.
 * English is the international fallback; Russian remains the semantic baseline.
 */

import type { AppLocale } from './locale'
import { catalogs, type MessageKey } from './dictionaries'

export type TranslateParams = Record<string, string | number>

export function translate (
	locale: AppLocale,
	key: MessageKey,
	params?: TranslateParams
): string {
	const catalog = catalogs[locale] ?? catalogs.en
	let text =
		catalog[key] ??
		catalogs.en[key] ??
		catalogs.ru[key] ??
		key
	if (params) {
		for (const [name, value] of Object.entries(params)) {
			text = text.split(`{${name}}`).join(String(value))
		}
	}
	return text
}

/** Bound translator for a fixed locale. */
export function createTranslator (locale: AppLocale) {
	return (key: MessageKey, params?: TranslateParams) =>
		translate(locale, key, params)
}

/**
 * Locale-aware plural category helpers.
 * Russian uses one/few/many; English uses one/other.
 */

import type { AppLocale } from './locale'
import { toIntlLocale } from './locale'

export type PluralCategory = 'one' | 'few' | 'many' | 'other'

function mapIntlCategory (raw: string): PluralCategory {
	if (raw === 'one' || raw === 'few' || raw === 'many' || raw === 'other') {
		return raw
	}
	return 'other'
}

/** Manual Slavic fallback when Intl.PluralRules is unavailable. */
function slavicFallback (count: number): PluralCategory {
	const n = Math.abs(Math.trunc(count))
	const mod100 = n % 100
	const mod10 = n % 10
	if (mod100 > 10 && mod100 < 20) {
		return 'many'
	}
	if (mod10 === 1) {
		return 'one'
	}
	if (mod10 >= 2 && mod10 <= 4) {
		return 'few'
	}
	return 'many'
}

export function pluralCategory (
	locale: AppLocale,
	count: number
): PluralCategory {
	const n = Math.abs(Math.trunc(count))
	try {
		if (typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function') {
			const rules = new Intl.PluralRules(toIntlLocale(locale))
			return mapIntlCategory(rules.select(n))
		}
	} catch {
		// Fall through to manual rules.
	}
	if (locale === 'ru' || locale === 'pl') {
		return slavicFallback(n)
	}
	if (locale === 'ja') {
		return 'other'
	}
	if (locale === 'fr' || locale === 'pt-BR') {
		return n === 0 || n === 1 ? 'one' : 'other'
	}
	return n === 1 ? 'one' : 'other'
}

/** Pick one/few/many/other form. Missing categories fall back sensibly. */
export function selectPlural (
	locale: AppLocale,
	count: number,
	forms: {
		one: string
		few?: string
		many?: string
		other: string
	}
): string {
	const cat = pluralCategory(locale, count)
	if (cat === 'one') {
		return forms.one
	}
	if (cat === 'few') {
		return forms.few ?? forms.other
	}
	if (cat === 'many') {
		return forms.many ?? forms.other
	}
	return forms.other
}

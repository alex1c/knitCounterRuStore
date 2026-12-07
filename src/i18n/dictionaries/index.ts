import type { AppLocale } from '../locale'
import { de } from './de'
import { en } from './en'
import { es } from './es'
import { fr } from './fr'
import { it } from './it'
import { ja } from './ja'
import { pl } from './pl'
import { ptBR } from './pt-BR'
import { ru, type MessageCatalog, type MessageKey } from './ru'
import { tr } from './tr'

export type { MessageCatalog, MessageKey }

/** All message catalogs keyed by resolved UI locale. */
export const catalogs: Record<AppLocale, MessageCatalog> = {
	ru,
	en,
	de,
	fr,
	es,
	'pt-BR': ptBR,
	it,
	pl,
	tr,
	ja,
}

/**
 * Ensures every catalog contains the same keys as the Russian baseline
 * and that no value is empty. Placeholder sets must also match.
 */
export function assertCatalogCompleteness (): {
	ok: boolean
	missing: Partial<Record<AppLocale, MessageKey[]>>
	placeholderMismatches: string[]
} {
	const baseline = Object.keys(ru) as MessageKey[]
	const missing: Partial<Record<AppLocale, MessageKey[]>> = {}
	const placeholderMismatches: string[] = []
	const placeholderRe = /\{[a-zA-Z0-9]+\}/g

	for (const locale of Object.keys(catalogs) as AppLocale[]) {
		const catalog = catalogs[locale]
		const absent = baseline.filter((key) => !(key in catalog) || !catalog[key])
		if (absent.length > 0) {
			missing[locale] = absent
		}
		for (const key of baseline) {
			const ruPlaceholders = [...(ru[key].match(placeholderRe) ?? [])].sort()
			const locPlaceholders = [...((catalog[key] ?? '').match(placeholderRe) ?? [])].sort()
			if (ruPlaceholders.join('|') !== locPlaceholders.join('|')) {
				placeholderMismatches.push(`${locale}:${key}`)
			}
		}
	}

	return {
		ok: Object.keys(missing).length === 0 && placeholderMismatches.length === 0,
		missing,
		placeholderMismatches,
	}
}

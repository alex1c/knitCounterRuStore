/**
 * Module-level active locale for domain helpers and non-React call sites.
 * React screens must also subscribe via useI18n so the tree re-renders.
 */

import {
	fallbackLocaleForStore,
	resolveAppLocale,
	type AppLocale,
	type LocalePreference,
} from './locale'
import { getDeviceLanguageTag } from './device-locale'
import { translate, type TranslateParams } from './translate'
import type { MessageKey } from './dictionaries'

let activeLocale: AppLocale = 'ru'
let activePreference: LocalePreference = 'system'
let storeFallback: AppLocale = 'ru'

/** Pins the store fallback used when preference is system and language is unknown. */
export function setStoreLocaleFallback (storeId: string | null | undefined): void {
	storeFallback = fallbackLocaleForStore(storeId)
}

export function getStoreLocaleFallback (): AppLocale {
	return storeFallback
}

/** Current resolved UI locale. Defaults to Russian until the provider resolves. */
export function getActiveLocale (): AppLocale {
	return activeLocale
}

export function getActiveLocalePreference (): LocalePreference {
	return activePreference
}

/** Updates runtime locale without persisting. Persistence lives in the provider. */
export function setActiveLocaleState (
	preference: LocalePreference,
	locale: AppLocale
): void {
	activePreference = preference
	activeLocale = locale
}

/** Resolves system preference using device language and store fallback. */
export function resolveLocaleFromPreference (
	preference: LocalePreference
): AppLocale {
	return resolveAppLocale(
		preference,
		getDeviceLanguageTag(),
		storeFallback
	)
}

/**
 * Translator used by domain, backup, calculators, and rewritten call sites.
 * Components that display copy should still call useI18n() so they re-render.
 */
export function uiT (key: MessageKey, params?: TranslateParams): string {
	return translate(activeLocale, key, params)
}

/** Test helper: force locale without React. */
export function setActiveLocaleForTests (locale: AppLocale): void {
	activeLocale = locale
	activePreference = locale
}

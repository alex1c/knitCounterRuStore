/**
 * I18n provider — preference persistence + immediate UI switch.
 * Preference lives in app_settings; changing language never rewrites user data.
 */

import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useState,
	type ReactNode,
} from 'react'

import { getActiveStoreId } from '@/config/active-store'
import type { SettingsRepository } from '@/repositories/SettingsRepository'
import type { UnitSystem } from '@/units/convert'
import {
	readUnitSystem,
	writeUnitSystem,
} from '@/units/settings'
import { setActiveUnitSystem } from '@/units/runtime'

import type { MessageKey } from './dictionaries'
import {
	LOCALE_NATIVE_NAMES,
	type AppLocale,
	type LocalePreference,
} from './locale'
import {
	readLocalePreference,
	writeLocalePreference,
} from './settings'
import {
	resolveLocaleFromPreference,
	setActiveLocaleState,
	setStoreLocaleFallback,
} from './runtime'
import { translate, type TranslateParams } from './translate'

type I18nContextValue = {
	preference: LocalePreference
	locale: AppLocale
	unitSystem: UnitSystem
	t: (key: MessageKey, params?: TranslateParams) => string
	setLocalePreference: (next: LocalePreference) => Promise<void>
	setUnitSystem: (next: UnitSystem) => Promise<void>
	reloadLocaleFromSettings: () => Promise<void>
	nativeName: (pref: LocalePreference) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

type I18nProviderProps = {
	settings: SettingsRepository | null
	/** Increments after backup restore so locale is re-read. */
	dataEpoch: number
	children: ReactNode
}

export function I18nProvider ({
	settings,
	dataEpoch,
	children,
}: I18nProviderProps) {
	// Store fallback is resolved once from the build flavor, not from language.
	setStoreLocaleFallback(
		(() => {
			try {
				return getActiveStoreId()
			} catch {
				return 'rustore'
			}
		})()
	)

	const [preference, setPreference] = useState<LocalePreference>('system')
	const [locale, setLocale] = useState<AppLocale>(() =>
		resolveLocaleFromPreference('system')
	)
	const [unitSystem, setUnitSystemState] = useState<UnitSystem>('metric')

	const applyPreference = useCallback((next: LocalePreference) => {
		const resolved = resolveLocaleFromPreference(next)
		setPreference(next)
		setLocale(resolved)
		setActiveLocaleState(next, resolved)
	}, [])

	const settingsToken = `${settings ? 'ready' : 'pending'}:${dataEpoch}`
	const [loadedToken, setLoadedToken] = useState('pending:0')
	// Adjust locale during render when settings become available or data is restored.
	if (settings && loadedToken !== settingsToken) {
		const pref = readLocalePreference(settings)
		const resolved = resolveLocaleFromPreference(pref)
		const units = readUnitSystem(settings)
		setLoadedToken(settingsToken)
		setPreference(pref)
		setLocale(resolved)
		setUnitSystemState(units)
		setActiveLocaleState(pref, resolved)
		setActiveUnitSystem(units)
	}

	const setLocalePreference = useCallback(
		async (next: LocalePreference) => {
			applyPreference(next)
			if (settings) {
				writeLocalePreference(settings, next)
			}
		},
		[applyPreference, settings]
	)

	const setUnitSystem = useCallback(
		async (next: UnitSystem) => {
			setUnitSystemState(next)
			setActiveUnitSystem(next)
			if (settings) {
				writeUnitSystem(settings, next)
			}
		},
		[settings]
	)

	const reloadLocaleFromSettings = useCallback(async () => {
		if (!settings) {
			return
		}
		applyPreference(readLocalePreference(settings))
		const units = readUnitSystem(settings)
		setUnitSystemState(units)
		setActiveUnitSystem(units)
	}, [applyPreference, settings])

	const t = useCallback(
		(key: MessageKey, params?: TranslateParams) =>
			translate(locale, key, params),
		[locale]
	)

	const nativeName = useCallback(
		(pref: LocalePreference) => {
			if (pref === 'system') {
				return t('language.system')
			}
			return LOCALE_NATIVE_NAMES[pref]
		},
		[t]
	)

	const value = useMemo(
		() => ({
			preference,
			locale,
			unitSystem,
			t,
			setLocalePreference,
			setUnitSystem,
			reloadLocaleFromSettings,
			nativeName,
		}),
		[
			preference,
			locale,
			unitSystem,
			t,
			setLocalePreference,
			setUnitSystem,
			reloadLocaleFromSettings,
			nativeName,
		]
	)

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

/** Access i18n from feature screens. */
export function useI18n (): I18nContextValue {
	const ctx = useContext(I18nContext)
	if (!ctx) {
		throw new Error('useI18n must be used within I18nProvider')
	}
	return ctx
}

/** Safe translator for modules that may render before provider mount. */
export function useOptionalI18n (): I18nContextValue {
	const ctx = useContext(I18nContext)
	if (ctx) {
		return ctx
	}
	const locale = resolveLocaleFromPreference('system')
	return {
		preference: 'system',
		locale,
		unitSystem: 'metric',
		t: (key, params) => translate(locale, key, params),
		setLocalePreference: async () => {},
		setUnitSystem: async () => {},
		reloadLocaleFromSettings: async () => {},
		nativeName: (pref) =>
			pref === 'system' ? 'System' : LOCALE_NATIVE_NAMES[pref],
	}
}

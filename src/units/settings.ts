/**
 * Unit-system preference persistence in existing app_settings.
 * Schema stays at version 6; this is a new key only.
 * Units stay independent from UI language, store, and consent.
 */

import type { SettingsRepository } from '@/repositories/SettingsRepository'

import { normalizeUnitSystem, type UnitSystem } from './convert'

export const UNIT_SETTING_KEY = 'ui.units'

export function readUnitSystem (
	settings: SettingsRepository | null
): UnitSystem {
	if (!settings) {
		return 'metric'
	}
	try {
		return normalizeUnitSystem(settings.getSetting(UNIT_SETTING_KEY)?.value)
	} catch {
		return 'metric'
	}
}

export function writeUnitSystem (
	settings: SettingsRepository,
	system: UnitSystem
): void {
	settings.setSetting(UNIT_SETTING_KEY, system)
}

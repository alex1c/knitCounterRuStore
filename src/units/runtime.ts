/**
 * Module-level active unit system for formatters and calculator boundaries.
 * React screens must subscribe via the i18n/units provider to re-render.
 */

import {
	normalizeUnitSystem,
	type UnitSystem,
} from './convert'

let activeUnitSystem: UnitSystem = 'metric'

export function getActiveUnitSystem (): UnitSystem {
	return activeUnitSystem
}

export function setActiveUnitSystem (system: UnitSystem): void {
	activeUnitSystem = normalizeUnitSystem(system)
}

export function setActiveUnitSystemForTests (system: UnitSystem): void {
	activeUnitSystem = system
}

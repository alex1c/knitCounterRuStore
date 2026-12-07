/**
 * Subscribes the screen to language and unit changes.
 * Isolated renderer tests can still mount screens without the provider.
 */

import { useOptionalI18n } from '@/i18n/provider'
import type { UnitSystem } from '@/units/convert'

export function useUnitSystem (): UnitSystem {
	return useOptionalI18n().unitSystem
}

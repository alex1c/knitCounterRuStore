/**
 * Keeps a numeric field in canonical metric units while the UI shows
 * the active Metric/Imperial value.
 * Switching units reformats from the stored canonical value so repeated
 * switches do not accumulate display-rounding error.
 */

import { useCallback, useState } from 'react'

import { parseFlexibleNumber } from '@/utils/numeric'
import {
	lengthInputToCm,
	weightInputToG,
	yarnLengthInputToM,
	type UnitSystem,
} from '@/units/convert'
import {
	formatCanonicalLengthInput,
	formatCanonicalWeightInput,
	formatCanonicalYarnLengthInput,
} from '@/units/displayInput'
import {
	parseLengthCmInput,
	parseOptionalLengthCmInput,
	parseOptionalWeightGInput,
	parseOptionalYarnLengthMInput,
	parseWeightGInput,
	parseYarnLengthMInput,
} from '@/units/parse'

import { useUnitSystem } from './useUnitSystem'

export type UnitBoundKind = 'length' | 'weight' | 'yarnLength'

function toCanonical (
	value: number,
	kind: UnitBoundKind,
	system: UnitSystem
): number {
	if (kind === 'length') return lengthInputToCm(value, system)
	if (kind === 'weight') return weightInputToG(value, system)
	return yarnLengthInputToM(value, system)
}

function fromCanonical (
	value: number,
	kind: UnitBoundKind,
	system: UnitSystem
): string {
	if (kind === 'length') return formatCanonicalLengthInput(value, system)
	if (kind === 'weight') return formatCanonicalWeightInput(value, system)
	return formatCanonicalYarnLengthInput(value, system)
}

function formatOrEmpty (
	canonical: number | null,
	kind: UnitBoundKind,
	system: UnitSystem
): string {
	if (canonical == null) return ''
	return fromCanonical(canonical, kind, system)
}

function parseFlexibleNumberSafe (input: string): number | null {
	if (input.trim() === '') return null
	try {
		return parseFlexibleNumber(input)
	} catch {
		return null
	}
}

/**
 * Field bound to a canonical metric value.
 * `initialCanonical` is always centimetres, grams, or metres.
 */
export function useUnitBoundField (
	initialCanonical: number | null,
	kind: UnitBoundKind
) {
	const unitSystem = useUnitSystem()
	const [canonical, setCanonical] = useState<number | null>(initialCanonical)
	const [value, setValue] = useState(() =>
		formatOrEmpty(initialCanonical, kind, unitSystem)
	)
	const [seenKind, setSeenKind] = useState(kind)
	const [seenSystem, setSeenSystem] = useState(unitSystem)

	// Adjust displayed text during render when quantity mode or units change.
	if (seenKind !== kind) {
		setSeenKind(kind)
		// Weight and yarn-length digits are not interchangeable (G2.4.8).
		// Reinterpreting the same display string under the new kind turned
		// yards into ounces (e.g. 450 m → ~492 yd → ~13.95 kg). Clear here;
		// the parent screen resets the correct default after mode changes.
		setCanonical(null)
		setValue('')
	} else if (seenSystem !== unitSystem) {
		setSeenSystem(unitSystem)
		if (canonical != null) {
			setValue(fromCanonical(canonical, kind, unitSystem))
		}
	}

	const setDisplay = useCallback((next: string) => {
		setValue(next)
		const parsed = parseFlexibleNumberSafe(next)
		setCanonical(parsed == null ? null : toCanonical(parsed, kind, unitSystem))
	}, [kind, unitSystem])

	const setFromCanonical = useCallback((nextCanonical: number | null) => {
		setCanonical(nextCanonical)
		setValue(formatOrEmpty(nextCanonical, kind, unitSystem))
	}, [kind, unitSystem])

	const reset = useCallback((nextCanonical: number | null) => {
		setCanonical(nextCanonical)
		setValue(formatOrEmpty(nextCanonical, kind, unitSystem))
	}, [kind, unitSystem])

	const requireCanonical = useCallback((label: string): number => {
		if (
			canonical != null &&
			value === fromCanonical(canonical, kind, unitSystem)
		) {
			return canonical
		}
		if (kind === 'length') return parseLengthCmInput(value, label, unitSystem)
		if (kind === 'weight') return parseWeightGInput(value, label, unitSystem)
		return parseYarnLengthMInput(value, label, unitSystem)
	}, [canonical, kind, unitSystem, value])

	const optionalCanonical = useCallback((): number | undefined => {
		if (value.trim() === '') return undefined
		if (
			canonical != null &&
			value === fromCanonical(canonical, kind, unitSystem)
		) {
			return canonical
		}
		if (kind === 'length') {
			return parseOptionalLengthCmInput(value, unitSystem)
		}
		if (kind === 'weight') {
			return parseOptionalWeightGInput(value, unitSystem)
		}
		return parseOptionalYarnLengthMInput(value, unitSystem)
	}, [canonical, kind, unitSystem, value])

	return {
		value,
		setValue: setDisplay,
		setFromCanonical,
		reset,
		requireCanonical,
		optionalCanonical,
	}
}

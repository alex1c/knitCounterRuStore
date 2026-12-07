/**
 * Converts already typed display values when the unit system changes.
 * Conversion uses exact canonical metric values and does not accumulate error.
 */

import { formatEditableNumber } from '@/i18n/format'
import { parseFlexibleNumber } from '@/utils/numeric'

import {
	cmToLengthDisplay,
	gToWeightDisplay,
	lengthInputToCm,
	mToYarnLengthDisplay,
	weightInputToG,
	yarnLengthInputToM,
	type UnitSystem,
} from './convert'

function convertField (
	value: string,
	from: UnitSystem,
	to: UnitSystem,
	toMetric: (value: number, system: UnitSystem) => number,
	fromMetric: (value: number, system: UnitSystem) => number
): string {
	if (from === to || value.trim() === '') {
		return value
	}
	const parsed = parseFlexibleNumber(value)
	if (parsed == null) {
		return value
	}
	const canonical = toMetric(parsed, from)
	// Editable fields must stay free of thousand grouping.
	return formatEditableNumber(fromMetric(canonical, to), 2)
}

export function convertDisplayedLength (
	value: string,
	from: UnitSystem,
	to: UnitSystem
): string {
	return convertField(value, from, to, lengthInputToCm, cmToLengthDisplay)
}

export function convertDisplayedWeight (
	value: string,
	from: UnitSystem,
	to: UnitSystem
): string {
	return convertField(value, from, to, weightInputToG, gToWeightDisplay)
}

export function convertDisplayedYarnLength (
	value: string,
	from: UnitSystem,
	to: UnitSystem
): string {
	return convertField(value, from, to, yarnLengthInputToM, mToYarnLengthDisplay)
}

/** Formats a canonical metric length for the current input field. */
export function formatCanonicalLengthInput (
	cm: number,
	system: UnitSystem
): string {
	return formatEditableNumber(cmToLengthDisplay(cm, system), 2)
}

export function formatCanonicalWeightInput (
	grams: number,
	system: UnitSystem
): string {
	return formatEditableNumber(gToWeightDisplay(grams, system), 2)
}

export function formatCanonicalYarnLengthInput (
	metres: number,
	system: UnitSystem
): string {
	return formatEditableNumber(mToYarnLengthDisplay(metres, system), 2)
}

/**
 * Converts localized numeric input into canonical metric values.
 * Comma and dot decimals are accepted by parseFlexibleNumber.
 */

import { CalculatorValidationError } from '@/domain/calculators/validation'
import { uiT } from '@/i18n/runtime'
import { finalizeNumber } from '@/utils/numeric'

import {
	lengthInputToCm,
	weightInputToG,
	yarnLengthInputToM,
	type UnitSystem,
} from './convert'
import { getActiveUnitSystem } from './runtime'

function requireNumber (input: string, label: string): number {
	const value = finalizeNumber(input)
	if (value == null) {
		throw new CalculatorValidationError(uiT('m0744', { p0: label }))
	}
	return value
}

export function parseLengthCmInput (
	input: string,
	label: string,
	system: UnitSystem = getActiveUnitSystem()
): number {
	return lengthInputToCm(requireNumber(input, label), system)
}

export function parseOptionalLengthCmInput (
	input: string,
	system: UnitSystem = getActiveUnitSystem()
): number | undefined {
	if (input.trim() === '') {
		return undefined
	}
	const value = finalizeNumber(input)
	if (value == null) {
		throw new CalculatorValidationError(uiT('m0399'))
	}
	return lengthInputToCm(value, system)
}

export function parseWeightGInput (
	input: string,
	label: string,
	system: UnitSystem = getActiveUnitSystem()
): number {
	return weightInputToG(requireNumber(input, label), system)
}

export function parseOptionalWeightGInput (
	input: string,
	system: UnitSystem = getActiveUnitSystem()
): number | undefined {
	if (input.trim() === '') {
		return undefined
	}
	const value = finalizeNumber(input)
	if (value == null) {
		throw new CalculatorValidationError(uiT('m0399'))
	}
	return weightInputToG(value, system)
}

export function parseYarnLengthMInput (
	input: string,
	label: string,
	system: UnitSystem = getActiveUnitSystem()
): number {
	return yarnLengthInputToM(requireNumber(input, label), system)
}

export function parseOptionalYarnLengthMInput (
	input: string,
	system: UnitSystem = getActiveUnitSystem()
): number | undefined {
	if (input.trim() === '') {
		return undefined
	}
	const value = finalizeNumber(input)
	if (value == null) {
		throw new CalculatorValidationError(uiT('m0399'))
	}
	return yarnLengthInputToM(value, system)
}

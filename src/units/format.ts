/**
 * Display-only unit formatting.
 * Canonical metric values stay unchanged; only the rendered unit changes.
 */

import { formatEditableNumber, formatNumber } from '@/i18n/format'
import { uiT } from '@/i18n/runtime'

import {
	cmToLengthDisplay,
	gToWeightDisplay,
	mToYarnLengthDisplay,
	per10CmToPer4In,
	type UnitSystem,
} from './convert'
import { getActiveUnitSystem } from './runtime'

/** Formats a length stored in centimetres. */
export function formatLengthCm (
	cm: number,
	fractionDigits = 1,
	system: UnitSystem = getActiveUnitSystem()
): string {
	const display = cmToLengthDisplay(cm, system)
	const key = system === 'imperial' ? 'units.inValue' : 'units.cmValue'
	return uiT(key, { p0: formatNumber(display, fractionDigits) })
}

/** Formats yarn weight stored in grams. */
export function formatWeightG (
	grams: number,
	fractionDigits = 0,
	system: UnitSystem = getActiveUnitSystem()
): string {
	const display = gToWeightDisplay(grams, system)
	const key = system === 'imperial' ? 'units.ozValue' : 'units.gValue'
	return uiT(key, { p0: formatNumber(display, fractionDigits) })
}

/** Formats yarn length stored in metres. */
export function formatYarnLengthM (
	metres: number,
	fractionDigits = 0,
	system: UnitSystem = getActiveUnitSystem()
): string {
	const display = mToYarnLengthDisplay(metres, system)
	const key = system === 'imperial' ? 'units.ydValue' : 'units.mValue'
	return uiT(key, { p0: formatNumber(display, fractionDigits) })
}

/**
 * Formats gauge from the canonical per-10-cm count.
 * Imperial shows the 4 in count and the unchanged 10 cm equivalent.
 */
export function formatGaugeCount (
	countPer10Cm: number,
	kind: 'stitches' | 'rows',
	system: UnitSystem = getActiveUnitSystem()
): string {
	const label = kind === 'rows' ? uiT('units.rows') : uiT('units.stitches')
	if (system === 'imperial') {
		const per4 = per10CmToPer4In(countPer10Cm)
		return uiT('units.gaugeImperial', {
			p0: formatNumber(per4, 2),
			p1: label,
			p2: formatNumber(countPer10Cm, 2),
		})
	}
	return uiT('units.gaugeMetric', {
		p0: formatNumber(countPer10Cm, 2),
		p1: label,
	})
}

/**
 * Active craft window only (10 cm or 4 in).
 * Sample explanations multiply into this window — never mix ×10 with inches.
 */
export function formatGaugePrimaryWindow (
	countPer10Cm: number,
	kind: 'stitches' | 'rows',
	system: UnitSystem = getActiveUnitSystem()
): string {
	const label = kind === 'rows' ? uiT('units.rows') : uiT('units.stitches')
	if (system === 'imperial') {
		const per4 = per10CmToPer4In(countPer10Cm)
		return `${formatNumber(per4, 2)} ${label} / 4 ${uiT('units.in')}`
	}
	return uiT('units.gaugeMetric', {
		p0: formatNumber(countPer10Cm, 2),
		p1: label,
	})
}

/** Multiplier used with the active gauge window in sample explanations. */
export function gaugeExplanationMultiplier (
	system: UnitSystem = getActiveUnitSystem()
): 4 | 10 {
	return system === 'imperial' ? 4 : 10
}

/** Formats a displayed input number without changing stored precision. */
export function formatUnitInput (
	value: number,
	fractionDigits = 2
): string {
	return formatEditableNumber(value, fractionDigits)
}

/** Appends the active length unit to a field label. */
export function lengthFieldLabel (
	label: string,
	system: UnitSystem = getActiveUnitSystem()
): string {
	const unit = system === 'imperial' ? uiT('units.in') : uiT('units.cm')
	return `${label}${uiT('units.dimensionHint', { p0: unit })}`
}

/** Appends the active weight unit to a field label. */
export function weightFieldLabel (
	label: string,
	system: UnitSystem = getActiveUnitSystem()
): string {
	const unit = system === 'imperial' ? uiT('units.oz') : uiT('units.g')
	return `${label}${uiT('units.dimensionHint', { p0: unit })}`
}

/** Appends the active yarn-length unit to a field label. */
export function yarnLengthFieldLabel (
	label: string,
	system: UnitSystem = getActiveUnitSystem()
): string {
	const unit = system === 'imperial' ? uiT('units.yd') : uiT('units.m')
	return `${label}${uiT('units.dimensionHint', { p0: unit })}`
}

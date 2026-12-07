/**
 * Exact craft-unit conversions.
 * Canonical storage stays centimetres, grams, and metres.
 * Intermediate values are never rounded here.
 *
 * Length: 1 in = 2.54 cm exactly.
 * Mass: 1 oz = 28.349523125 g exactly (avoirdupois).
 * Yarn length: 1 yd = 0.9144 m exactly.
 * Gauge: craft 4 in = 10.16 cm, not rounded to 10 cm.
 */

export type UnitSystem = 'metric' | 'imperial'

export const CM_PER_INCH = 2.54
export const GRAMS_PER_OUNCE = 28.349523125
export const METERS_PER_YARD = 0.9144
export const CM_PER_10 = 10
/** Craft gauge window used by CYC and US/UK patterns. */
export const CM_PER_4_INCHES = 4 * CM_PER_INCH

export const UNIT_SYSTEMS: readonly UnitSystem[] = ['metric', 'imperial'] as const

export function isUnitSystem (value: string): value is UnitSystem {
	return value === 'metric' || value === 'imperial'
}

export function normalizeUnitSystem (
	raw: string | null | undefined
): UnitSystem {
	if (raw != null && isUnitSystem(raw)) {
		return raw
	}
	return 'metric'
}

export function cmToIn (cm: number): number {
	return cm / CM_PER_INCH
}

export function inToCm (inches: number): number {
	return inches * CM_PER_INCH
}

export function gToOz (grams: number): number {
	return grams / GRAMS_PER_OUNCE
}

export function ozToG (ounces: number): number {
	return ounces * GRAMS_PER_OUNCE
}

export function mToYd (metres: number): number {
	return metres / METERS_PER_YARD
}

export function ydToM (yards: number): number {
	return yards * METERS_PER_YARD
}

/** Converts a displayed length into canonical centimetres. */
export function lengthInputToCm (value: number, system: UnitSystem): number {
	return system === 'imperial' ? inToCm(value) : value
}

/** Converts canonical centimetres into the active display unit. */
export function cmToLengthDisplay (cm: number, system: UnitSystem): number {
	return system === 'imperial' ? cmToIn(cm) : cm
}

export function weightInputToG (value: number, system: UnitSystem): number {
	return system === 'imperial' ? ozToG(value) : value
}

export function gToWeightDisplay (grams: number, system: UnitSystem): number {
	return system === 'imperial' ? gToOz(grams) : grams
}

export function yarnLengthInputToM (value: number, system: UnitSystem): number {
	return system === 'imperial' ? ydToM(value) : value
}

export function mToYarnLengthDisplay (metres: number, system: UnitSystem): number {
	return system === 'imperial' ? mToYd(metres) : metres
}

/**
 * Converts a stitch/row count per 10 cm into the same count per 4 in.
 * 4 in / 10 cm = 1.016 exactly.
 */
export function per10CmToPer4In (countPer10Cm: number): number {
	return countPer10Cm * (CM_PER_4_INCHES / CM_PER_10)
}

export function per4InToPer10Cm (countPer4In: number): number {
	return countPer4In * (CM_PER_10 / CM_PER_4_INCHES)
}

/**
 * Converts a gauge sample counted over a displayed width into
 * the canonical stitches/rows per 10 cm used by existing formulas.
 */
export function gaugeCountToPer10Cm (
	counted: number,
	sampleSizeDisplay: number,
	system: UnitSystem
): number {
	const sampleCm = lengthInputToCm(sampleSizeDisplay, system)
	return (counted / sampleCm) * CM_PER_10
}

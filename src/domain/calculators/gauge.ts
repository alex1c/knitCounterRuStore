/**
 * Gauge density calculator — normalizes to stitches/rows per 10 cm.
 *
 * Explanations use the same canonical values as the result, but the displayed
 * sample formula follows the active unit window: ×10 for metric (10 cm),
 * ×4 for imperial (4 in).
 */

import { uiT } from '@/i18n/runtime'
import {
	formatGaugePrimaryWindow,
	gaugeExplanationMultiplier,
} from '@/units/format'
import { getActiveUnitSystem } from '@/units/runtime'
import { formatLengthCm } from './rounding'
import type { CalculatorResult } from './types'
import { requireFiniteResult, requirePositive } from './validation'

export type GaugeInput = {
	sampleWidthCm: number
	sampleHeightCm: number
	stitchesCounted: number
	rowsCounted: number
}

export type GaugeResult = {
	stitchesPer10Cm: number
	rowsPer10Cm: number
	stitchesPerCm: number
	rowsPerCm: number
}

/** Shared explanation params so the formula matches the computed gauge. */
type GaugeSampleExplain = {
	counted: number
	sampleCm: number
	per10Cm: number
	kind: 'stitches' | 'rows'
	messageKey: 'm0054' | 'm0050'
}

/**
 * Builds one sample line from the same numbers used for the calculator result.
 */
export function explainGaugeSample (input: GaugeSampleExplain): string {
	const system = getActiveUnitSystem()
	return uiT(input.messageKey, {
		p0: input.counted,
		p1: formatLengthCm(input.sampleCm, 2),
		p2: gaugeExplanationMultiplier(system),
		p3: formatGaugePrimaryWindow(input.per10Cm, input.kind, system),
	})
}

export function calculateGauge (
	input: GaugeInput
): CalculatorResult<GaugeResult> {
	const width = requirePositive(input.sampleWidthCm, uiT('m0809'))
	const height = requirePositive(input.sampleHeightCm, uiT('m0140'))
	const stitches = requirePositive(input.stitchesCounted, uiT('m0501'))
	const rows = requirePositive(input.rowsCounted, uiT('m0622'))

	const stitchesPerCm = requireFiniteResult(stitches / width)
	const rowsPerCm = requireFiniteResult(rows / height)
	const stitchesPer10 = requireFiniteResult(stitchesPerCm * 10)
	const rowsPer10 = requireFiniteResult(rowsPerCm * 10)

	const explanation: string[] = [
		explainGaugeSample({
			counted: stitches,
			sampleCm: width,
			per10Cm: stitchesPer10,
			kind: 'stitches',
			messageKey: 'm0054',
		}),
		explainGaugeSample({
			counted: rows,
			sampleCm: height,
			per10Cm: rowsPer10,
			kind: 'rows',
			messageKey: 'm0050',
		}),
	]

	return {
		value: {
			stitchesPer10Cm: stitchesPer10,
			rowsPer10Cm: rowsPer10,
			stitchesPerCm,
			rowsPerCm,
		},
		explanation,
	}
}

/**
 * G2.4.4 — gauge sample explanations must use the active craft window.
 */

import {
	calculateGauge,
	explainGaugeSample,
} from '@/domain/calculators/gauge'
import { setActiveLocaleForTests } from '@/i18n/runtime'
import { per10CmToPer4In } from '@/units/convert'
import { setActiveUnitSystemForTests } from '@/units/runtime'

describe('G2.4.4 gauge explanation window', () => {
	afterEach(() => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
	})

	it('keeps numeric gauge results while fixing the imperial sample formula', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('imperial')

		const result = calculateGauge({
			sampleWidthCm: 12,
			sampleHeightCm: 12,
			stitchesCounted: 24,
			rowsCounted: 33,
		})

		// Canonical results stay on the 10 cm model.
		expect(result.value.stitchesPer10Cm).toBe(20)
		expect(result.value.rowsPer10Cm).toBe(27.5)
		expect(per10CmToPer4In(20)).toBeCloseTo(20.32, 2)

		const stitchLine = result.explanation[0]
		expect(stitchLine).toContain('4.72 in')
		expect(stitchLine).toContain('× 4 =')
		expect(stitchLine).toContain('20.32 stitches / 4 in')
		expect(stitchLine).not.toContain('× 10')
		// Reproduce the rejected defective shape and assert it is gone.
		expect(stitchLine).not.toBe(
			'24 stitches / 4.72 in × 10 = 20.32 stitches / 4 in'
		)
		expect(stitchLine).toBe(
			'24 stitches / 4.72 in × 4 = 20.32 stitches / 4 in'
		)

		const rowLine = result.explanation[1]
		expect(rowLine).toContain('× 4 =')
		expect(rowLine).toContain('rows / 4 in')
		expect(rowLine).not.toContain('× 10')
	})

	it('keeps the metric sample formula on × 10 and / 10 cm', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')

		const result = calculateGauge({
			sampleWidthCm: 12,
			sampleHeightCm: 12,
			stitchesCounted: 24,
			rowsCounted: 33,
		})

		expect(result.value.stitchesPer10Cm).toBe(20)
		expect(result.explanation[0]).toBe(
			'24 stitches / 12 cm × 10 = 20 stitches / 10 cm'
		)
		expect(result.explanation[1]).toBe(
			'33 rows / 12 cm × 10 = 27.5 rows / 10 cm'
		)
		expect(result.explanation[0]).not.toContain('× 4')
	})

	it('builds stitch and row lines from one shared explanation helper', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('imperial')

		expect(
			explainGaugeSample({
				counted: 24,
				sampleCm: 12,
				per10Cm: 20,
				kind: 'stitches',
				messageKey: 'm0054',
			})
		).toBe('24 stitches / 4.72 in × 4 = 20.32 stitches / 4 in')

		expect(
			explainGaugeSample({
				counted: 33,
				sampleCm: 12,
				per10Cm: 27.5,
				kind: 'rows',
				messageKey: 'm0050',
			})
		).toBe('33 rows / 4.72 in × 4 = 27.94 rows / 4 in')
	})
})

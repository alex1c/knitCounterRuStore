/**
 * G2.4.6 — gauge screen wires Calculate into unit-aware explanation helpers.
 */

import React from 'react'
import { Text, TextInput } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'

import GaugeCalculator from '@/app/calculators/gauge'
import { setActiveLocaleForTests } from '@/i18n/runtime'
import { setActiveUnitSystemForTests } from '@/units/runtime'
import type { UnitSystem } from '@/units/convert'

let mockUnitSystem: UnitSystem = 'metric'

jest.mock('expo-router', () => {
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const ReactLocal = require('react')
	return {
		useFocusEffect: (cb: () => void | (() => void)) => {
			ReactLocal.useEffect(() => {
				const cleanup = cb()
				return typeof cleanup === 'function' ? cleanup : undefined
			}, [cb])
		},
		useSegments: () => ['calculators'],
	}
})

jest.mock('@/hooks/useUnitSystem', () => ({
	useUnitSystem: () => mockUnitSystem,
}))

jest.mock('@/services/AnalyticsService', () => ({
	Analytics: {
		calculatorOpened: jest.fn(),
		calculatorCalculated: jest.fn(),
	},
}))

jest.mock('@/services/InterstitialAdService', () => ({
	InterstitialAdService: {
		onCalculatorLeave: jest.fn(async () => undefined),
		onSuccessfulCalculation: jest.fn(async () => undefined),
	},
}))

jest.mock('react-native-safe-area-context', () => {
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const ReactLocal = require('react')
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const { View } = require('react-native')
	return {
		SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
			ReactLocal.createElement(View, props, children),
		useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
	}
})

jest.mock('@/components/ads/AppBanner', () => {
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const ReactLocal = require('react')
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	const { View } = require('react-native')
	return {
		AppBanner: () =>
			ReactLocal.createElement(View, { testID: 'gauge-banner' }),
	}
})

function collectText (tree: TestRenderer.ReactTestRenderer): string[] {
	return tree.root
		.findAllByType(Text)
		.map((node) => String(node.props.children ?? ''))
		.flatMap((value) =>
			Array.isArray(value) ? value.map(String) : [String(value)]
		)
}

function pressCalculate (tree: TestRenderer.ReactTestRenderer): void {
	const button = tree.root.find(
		(node) =>
			node.props.accessibilityLabel === 'Calculate' &&
			typeof node.props.onPress === 'function'
	)
	act(() => {
		button.props.onPress()
	})
}

function enterGaugeInputs (
	tree: TestRenderer.ReactTestRenderer,
	values: {
		width?: string
		height?: string
		stitches: string
		rows: string
	}
): void {
	const inputs = tree.root.findAllByType(TextInput)
	expect(inputs).toHaveLength(4)
	act(() => {
		// Width/height are optional so imperial can keep the canonical 12 cm
		// sample that the screen already shows as 4.72 in.
		if (values.width != null) inputs[0].props.onChangeText?.(values.width)
		if (values.height != null) inputs[1].props.onChangeText?.(values.height)
		inputs[2].props.onChangeText?.(values.stitches)
		inputs[3].props.onChangeText?.(values.rows)
	})
}

describe('G2.4.6 gauge calculator screen explanations', () => {
	afterEach(() => {
		mockUnitSystem = 'metric'
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
	})

	it('shows metric ×10 formulas and results after Calculate', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
		mockUnitSystem = 'metric'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<GaugeCalculator />)
		})

		enterGaugeInputs(tree, {
			width: '12',
			height: '12',
			stitches: '24',
			rows: '33',
		})
		pressCalculate(tree)

		const text = collectText(tree)
		expect(text).toContain(
			'24 stitches / 12 cm × 10 = 20 stitches / 10 cm'
		)
		expect(text).toContain(
			'33 rows / 12 cm × 10 = 27.5 rows / 10 cm'
		)
		expect(text).toContain('20 stitches / 10 cm')
		expect(text).toContain('27.5 rows / 10 cm')
		expect(text.some((line) => line.includes('× 4 ='))).toBe(false)

		act(() => {
			tree.unmount()
		})
	})

	it('shows imperial ×4 formulas and results after Calculate', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('imperial')
		mockUnitSystem = 'imperial'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<GaugeCalculator />)
		})

		// Defaults already show 4.72 in for the canonical 12 cm sample.
		enterGaugeInputs(tree, { stitches: '24', rows: '33' })
		const inputs = tree.root.findAllByType(TextInput)
		expect(inputs[0].props.value).toBe('4.72')
		expect(inputs[1].props.value).toBe('4.72')
		pressCalculate(tree)

		const text = collectText(tree)
		expect(text).toContain(
			'24 stitches / 4.72 in × 4 = 20.32 stitches / 4 in'
		)
		expect(text).toContain(
			'33 rows / 4.72 in × 4 = 27.94 rows / 4 in'
		)
		expect(text).toContain(
			'20.32 stitches / 4 in · equivalent 20 / 10 cm'
		)
		expect(text).toContain(
			'27.94 rows / 4 in · equivalent 27.5 / 10 cm'
		)
		expect(text.some((line) => /4\.72 in × 10/.test(line))).toBe(false)

		act(() => {
			tree.unmount()
		})
	})
})

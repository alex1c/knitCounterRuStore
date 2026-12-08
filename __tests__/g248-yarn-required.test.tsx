/**
 * G2.4.8 — yarn-required screen regressions:
 * 1) meters→grams in imperial must reset to 450 g (≈15.87 oz), not yards-as-oz
 * 2) length mode with empty skein length must validate (no weight fallback)
 * 3) Clear / calculate stay coherent across mode switches
 */

import React from 'react'
import { Text, TextInput } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'

import YarnRequiredCalculator from '@/app/calculators/yarn-required'
import { setActiveLocaleForTests } from '@/i18n/runtime'
import { setActiveUnitSystemForTests } from '@/units/runtime'
import { gToOz, mToYd, type UnitSystem } from '@/units/convert'
import { formatEditableNumber } from '@/i18n/format'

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

jest.mock('@/providers/DatabaseProvider', () => ({
	useDatabase: () => ({
		yarnRepository: { listYarns: () => [] },
	}),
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
			ReactLocal.createElement(View, { testID: 'yarn-required-banner' }),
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

function pressByLabel (
	tree: TestRenderer.ReactTestRenderer,
	label: string
): void {
	const button = tree.root.find(
		(node) =>
			node.props.accessibilityLabel === label &&
			typeof node.props.onPress === 'function'
	)
	act(() => {
		button.props.onPress()
	})
}

describe('G2.4.8 yarn-required screen', () => {
	afterEach(() => {
		mockUnitSystem = 'metric'
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
	})

	it('reproduces and fixes imperial meters→grams resetting to ~15.87 oz (450 g)', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('imperial')
		mockUnitSystem = 'imperial'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<YarnRequiredCalculator />)
		})

		// Start in grams: 450 g → ounces.
		const expectedOz = formatEditableNumber(gToOz(450), 2)
		expect(tree.root.findAllByType(TextInput)[0].props.value).toBe(
			expectedOz
		)

		// Switch to length mode, enter 450 m as yards, then back to grams.
		pressByLabel(tree, 'By length (m)')
		const lengthInputs = tree.root.findAllByType(TextInput)
		// required length is first numeric field in meters mode.
		act(() => {
			lengthInputs[0].props.onChangeText?.(
				formatEditableNumber(mToYd(450), 2)
			)
		})
		pressByLabel(tree, 'By weight (g)')

		const requiredAfter = tree.root.findAllByType(TextInput)[0].props.value
		expect(requiredAfter).toBe(expectedOz)
		// Bug showed ~492 oz reinterpreted → ~13.95 kg. Guard that regression.
		expect(Number.parseFloat(String(requiredAfter).replace(',', '.'))).toBeLessThan(
			20
		)

		act(() => {
			tree.unmount()
		})
	})

	it('rejects empty skein length in meters mode instead of falling back to weight', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
		mockUnitSystem = 'metric'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<YarnRequiredCalculator />)
		})

		pressByLabel(tree, 'By length (m)')
		const inputs = tree.root.findAllByType(TextInput)
		// required meters + skein length + reserve + price
		act(() => {
			inputs[0].props.onChangeText?.('900')
			// leave skein length empty
			inputs[2].props.onChangeText?.('10')
		})
		pressByLabel(tree, 'Calculate')

		const text = collectText(tree).join('\n')
		expect(text.toLowerCase()).toMatch(/skein length|required|enter|fill|number/i)
		// Must not produce a skein-purchase result line from weight fallback.
		expect(text).not.toMatch(/buy\s+\d+\s+skein/i)

		act(() => {
			tree.unmount()
		})
	})

	it('calculates grams mode and Clear restores mode-aware defaults', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
		mockUnitSystem = 'metric'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<YarnRequiredCalculator />)
		})

		pressByLabel(tree, 'Calculate')
		const afterCalc = collectText(tree).join('\n')
		expect(afterCalc.length).toBeGreaterThan(0)

		pressByLabel(tree, 'By length (m)')
		pressByLabel(tree, 'Clear')
		const inputs = tree.root.findAllByType(TextInput)
		// required length cleared for meters mode
		expect(inputs[0].props.value).toBe('')

		pressByLabel(tree, 'By weight (g)')
		pressByLabel(tree, 'Clear')
		expect(tree.root.findAllByType(TextInput)[0].props.value).toBe('450')

		act(() => {
			tree.unmount()
		})
	})
})

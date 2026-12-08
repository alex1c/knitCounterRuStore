/**
 * G2.4.8 — yarn-substitution distinguishable length labels (all locales)
 * and unit-aware field suffixes.
 */

import React from 'react'
import { Text, TextInput } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'

import YarnSubstitutionCalculator from '@/app/calculators/yarn-substitution'
import { catalogs } from '@/i18n/dictionaries'
import type { AppLocale } from '@/i18n/locale'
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
			ReactLocal.createElement(View, { testID: 'yarn-sub-banner' }),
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

describe('G2.4.8 yarn-substitution labels', () => {
	afterEach(() => {
		mockUnitSystem = 'metric'
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
	})

	it('keeps distinct original/replacement length keys in all 10 catalogs', () => {
		const locales = Object.keys(catalogs) as AppLocale[]
		for (const locale of locales) {
			const catalog = catalogs[locale]
			const original = catalog['units.originalLengthPerSkein']
			const replacement = catalog['units.replacementLengthPerSkein']
			expect(original).toBeTruthy()
			expect(replacement).toBeTruthy()
			expect(original).not.toBe(replacement)
			expect(original).not.toBe(catalog['units.lengthPerSkein'])
			expect(replacement).not.toBe(catalog['units.lengthPerSkein'])
		}
	})

	it('shows distinct metric labels and names the empty original field on validate', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('metric')
		mockUnitSystem = 'metric'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<YarnSubstitutionCalculator />)
		})

		const labels = collectText(tree)
		expect(
			labels.some((line) => line.includes('Original skein length'))
		).toBe(true)
		expect(
			labels.some((line) => line.includes('Replacement skein length'))
		).toBe(true)
		expect(labels.some((line) => /\(m\)/.test(line))).toBe(true)

		const inputs = tree.root.findAllByType(TextInput)
		// origSkeins, origMeters, replMeters, replWeight, reserve, price
		act(() => {
			inputs[1].props.onChangeText?.('')
		})
		pressByLabel(tree, 'Calculate')

		// Error copy must name the original field (labels remain visible too).
		expect(collectText(tree)).toContain('Enter Original skein length')

		act(() => {
			tree.unmount()
		})
	})

	it('uses yard suffixes in imperial labels', () => {
		setActiveLocaleForTests('en')
		setActiveUnitSystemForTests('imperial')
		mockUnitSystem = 'imperial'

		let tree!: TestRenderer.ReactTestRenderer
		act(() => {
			tree = TestRenderer.create(<YarnSubstitutionCalculator />)
		})

		const labels = collectText(tree)
		expect(labels.some((line) => /\(yd\)/.test(line))).toBe(true)
		expect(labels.some((line) => /\(oz\)/.test(line))).toBe(true)

		act(() => {
			tree.unmount()
		})
	})
})

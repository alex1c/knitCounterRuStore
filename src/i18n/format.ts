/**
 * Display-only date/number formatting for the active UI locale.
 * Storage remains UTC ISO and local-calendar keys.
 */

import type { AppLocale } from './locale'
import { toIntlLocale } from './locale'
import { getActiveLocale } from './runtime'

/** Locale-aware number with optional fraction digits. */
export function formatNumber (
	value: number,
	fractionDigits = 2,
	locale: AppLocale = getActiveLocale()
): string {
	return value.toLocaleString(toIntlLocale(locale), {
		minimumFractionDigits: 0,
		maximumFractionDigits: fractionDigits,
	})
}

/**
 * Locale-aware number for editable TextInputs.
 * Never inserts thousand separators so EN/DE/RU re-edits stay parseable.
 */
export function formatEditableNumber (
	value: number,
	fractionDigits = 2,
	locale: AppLocale = getActiveLocale()
): string {
	return value.toLocaleString(toIntlLocale(locale), {
		useGrouping: false,
		minimumFractionDigits: 0,
		maximumFractionDigits: fractionDigits,
	})
}

/** Locale-aware date + time for backup preview and diary. */
export function formatDateTime (
	isoTimestamp: string,
	locale: AppLocale = getActiveLocale()
): string {
	const date = new Date(isoTimestamp)
	if (Number.isNaN(date.getTime())) {
		return isoTimestamp
	}
	return date.toLocaleString(toIntlLocale(locale), {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
}

/** Locale-aware short weekday + day label for chart bars. */
export function formatShortDay (
	dateKey: string,
	locale: AppLocale = getActiveLocale()
): string {
	const parsed = Date.parse(`${dateKey}T12:00:00`)
	if (Number.isNaN(parsed)) {
		return dateKey.slice(5)
	}
	const date = new Date(parsed)
	const weekday = date.toLocaleDateString(toIntlLocale(locale), {
		weekday: 'short',
	})
	return `${weekday} ${date.getDate()}`
}

/** Time only for diary rows. */
export function formatLocalClock (
	isoUtc: string,
	locale: AppLocale = getActiveLocale()
): string {
	const parsed = Date.parse(isoUtc)
	if (Number.isNaN(parsed)) {
		return ''
	}
	return new Date(parsed).toLocaleTimeString(toIntlLocale(locale), {
		hour: '2-digit',
		minute: '2-digit',
	})
}

/** Long day-month, optionally with year. */
export function formatDayMonth (
	date: Date,
	includeYear: boolean,
	locale: AppLocale = getActiveLocale()
): string {
	return date.toLocaleDateString(toIntlLocale(locale), {
		day: 'numeric',
		month: 'long',
		year: includeYear ? 'numeric' : undefined,
	})
}

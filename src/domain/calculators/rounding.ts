/**
 * Centralized rounding and formatting for knitting calculators.
 */

import { formatNumber } from '@/i18n/format';
import { getActiveLocale, uiT } from '@/i18n/runtime';
import { formatNumberRu } from '@/utils/numeric';
import { cmToLengthDisplay } from '@/units/convert';
import { getActiveUnitSystem } from '@/units/runtime';
import {
  formatGaugeCount,
  formatLengthCm,
  formatWeightG,
  formatYarnLengthM,
} from '@/units/format';

export { formatLengthCm } from '@/units/format';

/** Active length unit token for density labels (cm or in). */
export function activeLengthUnitLabel(): string {
  return getActiveUnitSystem() === 'imperial'
    ? uiT('units.in')
    : uiT('units.cm');
}

/**
 * Stitch/row density in the active length unit.
 * Imperial explanations must use sts/in with inch lengths, not sts/cm.
 */
export function countPerActiveLength(
  count: number,
  lengthCm: number
): number {
  const lengthDisplay = cmToLengthDisplay(lengthCm, getActiveUnitSystem());
  return count / lengthDisplay;
}

/** Formats density for calculator explanations. */
export function formatCountPerActiveLength(
  count: number,
  lengthCm: number,
  fractionDigits = 2
): string {
  return formatNumber(
    countPerActiveLength(count, lengthCm),
    fractionDigits
  );
}

/** Round to nearest integer for stitch/row theoretical counts. */
export function roundToNearestInt(value: number): number {
  return Math.round(value);
}

/** Always round skein purchase counts up. */
export function ceilSkeins(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const nearestInteger = Math.round(value);
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(value)) * 16;
  return Math.abs(value - nearestInteger) <= tolerance
    ? nearestInteger
    : Math.ceil(value);
}

/** Apply reserve percentage (e.g. 10 → 10%). */
export function applyReservePercent(value: number, reservePercent: number): number {
  return value * (1 + reservePercent / 100);
}

/** Format a canonical centimetre length for the active unit system. */
export function formatCm(value: number): string {
  return formatLengthCm(value, 1);
}

/** Format gauge per 10 cm. Unit tokens stay language-neutral at the call site. */
export function formatGaugePer10(
  value: number,
  unit: 'петель' | 'petель' | 'рядов' | 'stitches' | 'rows'
): string {
  const kind = unit === 'рядов' || unit === 'rows' ? 'rows' : 'stitches';
  return formatGaugeCount(value, kind);
}

/** Format canonical grams for the active unit system. */
export function formatGrams(value: number): string {
  const digits =
    getActiveUnitSystem() === 'imperial'
      ? 2
      : getActiveLocale() === 'ru'
        ? 0
        : 1;
  return formatWeightG(value, digits);
}

/** Format canonical metres for the active unit system. */
export function formatMeters(value: number): string {
  return formatYarnLengthM(value, 1);
}

/** Format fractional skeins for estimates. */
export function formatSkeinEstimate(value: number): string {
  return uiT('m0031', { p0: formatNumberRu(value, 1) });
}

/** Format integer skein purchase count. */
export function formatSkeinPurchase(count: number): string {
  return `${count} ${skeinWord(count)}`;
}

function skeinWord(count: number): string {
  const locale = getActiveLocale();
  if (locale === 'ru' || locale === 'pl') {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return uiT('m0321');
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return uiT('m0314');
    return uiT('m0319');
  }
  if (locale === 'fr' || locale === 'pt-BR') {
    return count <= 1 ? uiT('m0321') : uiT('m0319');
  }
  return count === 1 ? uiT('m0321') : uiT('m0319');
}

/**
 * Centralized rounding and formatting for knitting calculators.
 */

import { getActiveLocale, uiT } from '@/i18n/runtime';
import { formatNumberRu } from '@/utils/numeric';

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

/** Format cm with up to 1 decimal. */
export function formatCm(value: number): string {
  return uiT('m0032', { p0: formatNumberRu(value, 1) });
}

/** Format gauge per 10 cm. Unit tokens stay language-neutral at the call site. */
export function formatGaugePer10(
  value: number,
  unit: 'петель' | 'petель' | 'рядов' | 'stitches' | 'rows'
): string {
  const label =
    unit === 'рядов' || unit === 'rows' ? uiT('m0618') : uiT('m0497');
  return uiT('m0033', { p0: formatNumberRu(value, 2), p1: label });
}

/** Format grams. */
export function formatGrams(value: number): string {
  return uiT('m0029', { p0: formatNumberRu(Math.round(value), 0) });
}

/** Format meters. */
export function formatMeters(value: number): string {
  return uiT('m0030', { p0: formatNumberRu(value, 0) });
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
  if (getActiveLocale() === 'en') {
    return count === 1 ? uiT('m0321') : uiT('m0319');
  }
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return uiT('m0321');
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return uiT('m0314');
  return uiT('m0319');
}

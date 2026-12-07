/**
 * Yarn display helpers for list cards and detail screens.
 */

import { uiT } from '@/i18n/runtime';
import type { Yarn } from '@/domain/types';
import {
  calcTotalLengthM,
  calcTotalWeightG,
  formatMoneyMinor,
  formatSkeinQuantity,
} from '@/utils/yarnQuantity';
import { formatWeightG, formatYarnLengthM } from '@/units/format';

/** Primary title line: "Alize Lanagold" or just name. */
export function formatYarnTitle(yarn: Yarn): string {
  if (yarn.brand?.trim()) {
    return `${yarn.brand.trim()} ${yarn.name}`;
  }
  return yarn.name;
}

/** Color and dye lot line, e.g. "Цвет 62 · партия 1814". */
export function formatYarnColorLine(yarn: Yarn): string | null {
  const parts: string[] = [];
  if (yarn.colorName?.trim()) {
    parts.push(yarn.colorName.trim());
  } else if (yarn.colorCode?.trim()) {
    parts.push(uiT('m0782', { p0: yarn.colorCode.trim() }));
  }
  if (yarn.dyeLot?.trim()) {
    parts.push(uiT('m0489', { p0: yarn.dyeLot.trim() }));
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** Quantity summary with optional derived weight/length. */
export function formatYarnQuantitySummary(yarn: Yarn): string {
  const parts: string[] = [formatSkeinQuantity(yarn.quantityMilliskeins)];

  const weight = calcTotalWeightG(
    yarn.quantityMilliskeins,
    yarn.weightPerSkeinG
  );
  if (weight != null) {
    parts.push(formatWeightG(weight, 0));
  }

  const length = calcTotalLengthM(
    yarn.quantityMilliskeins,
    yarn.lengthPerSkeinM
  );
  if (length != null) {
    parts.push(formatYarnLengthM(length, 0));
  }

  return parts.join(' · ');
}

/** Price line for detail view. */
export function formatYarnPriceLine(yarn: Yarn): string | null {
  if (yarn.purchasePriceMinor == null) return null;
  return uiT('m0028', { p0: formatMoneyMinor(yarn.purchasePriceMinor, yarn.currency) });
}

/** Inventory value if price is known. */
export function formatYarnInventoryValue(yarn: Yarn): string | null {
  if (yarn.purchasePriceMinor == null) return null;
  const totalMinor = Math.round(
    (yarn.quantityMilliskeins / 1000) * yarn.purchasePriceMinor
  );
  return formatMoneyMinor(totalMinor, yarn.currency);
}

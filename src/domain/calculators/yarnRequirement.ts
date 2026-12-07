/**
 * Yarn requirement — grams or meters modes with reserve and ceil skein purchase.
 */

import { formatNumber } from '@/i18n/format';
import { uiT } from '@/i18n/runtime';
import { formatStoreMoneyLabel } from '@/utils/yarnQuantity';
import {
  applyReservePercent,
  ceilSkeins,
  formatGrams,
  formatMeters,
  formatSkeinPurchase,
} from './rounding';
import type { CalculatorResult } from './types';
import { requireFiniteResult, requireNonNegative, requirePositive } from './validation';

export type YarnFromGramsInput = {
  mode: 'grams';
  requiredGrams: number;
  weightPerSkeinG: number;
  lengthPerSkeinM?: number;
  reservePercent?: number;
  pricePerSkeinMinor?: number;
};

export type YarnFromMetersInput = {
  mode: 'meters';
  requiredMeters: number;
  metersPerSkein: number;
  weightPerSkeinG?: number;
  reservePercent?: number;
  pricePerSkeinMinor?: number;
};

export type YarnRequirementInput = YarnFromGramsInput | YarnFromMetersInput;

export type YarnRequirementResult = {
  withReserveGrams: number | null;
  withReserveMeters: number | null;
  skeinsToBuy: number;
  totalCostMinor: number | null;
};

export function calculateYarnRequirement(
  input: YarnRequirementInput
): CalculatorResult<YarnRequirementResult> {
  const reserve = requireNonNegative(input.reservePercent ?? 10, uiT('m0225'));

  if (input.mode === 'grams') {
    const required = requireNonNegative(input.requiredGrams, uiT('m0444'));
    const weight = requirePositive(input.weightPerSkeinG, uiT('m0102'));
    const withReserve = requireFiniteResult(applyReservePercent(required, reserve));
    const skeins = ceilSkeins(withReserve / weight);
    const withReserveMeters =
      input.lengthPerSkeinM != null
        ? (withReserve / weight) * input.lengthPerSkeinM
        : null;

    const explanation = [
      `${formatGrams(required)} × ${1 + reserve / 100} = ${formatGrams(withReserve)}`,
      `${formatGrams(withReserve)} / ${formatGrams(weight)} = ${formatNumber(withReserve / weight, 2)}`,
      uiT('m0532', { p0: formatSkeinPurchase(skeins) }),
    ];

    const costMinor = calculateCostMinor(skeins, input.pricePerSkeinMinor);
    if (costMinor != null) {
      explanation.push(
        formatStoreMoneyLabel('m0690', { p0: formatNumber(costMinor / 100, 2) })
      );
    }

    return {
      value: {
        withReserveGrams: withReserve,
        withReserveMeters,
        skeinsToBuy: skeins,
        totalCostMinor: costMinor,
      },
      explanation,
    };
  }

  const requiredM = requireNonNegative(input.requiredMeters, uiT('m0428'));
  const metersPerSkein = requirePositive(input.metersPerSkein, uiT('m0297'));
  const withReserveM = requireFiniteResult(applyReservePercent(requiredM, reserve));
  const skeins = ceilSkeins(withReserveM / metersPerSkein);

  const explanation = [
    `${formatMeters(requiredM)} × ${1 + reserve / 100} = ${formatMeters(withReserveM)}`,
    `${formatMeters(withReserveM)} / ${formatMeters(metersPerSkein)} = ${formatNumber(withReserveM / metersPerSkein, 2)}`,
    uiT('m0532', { p0: formatSkeinPurchase(skeins) }),
  ];

  const costMinor = calculateCostMinor(skeins, input.pricePerSkeinMinor);

  return {
    value: {
      withReserveGrams: null,
      withReserveMeters: withReserveM,
      skeinsToBuy: skeins,
      totalCostMinor: costMinor,
    },
    explanation,
  };
}

function calculateCostMinor(skeins: number, priceMinor: number | undefined): number | null {
  if (priceMinor == null) return null;
  if (!Number.isSafeInteger(priceMinor) || priceMinor < 0) {
    throw new Error(uiT('m0786'));
  }
  const total = skeins * priceMinor;
  if (!Number.isSafeInteger(total)) throw new Error(uiT('m0689'));
  return total;
}

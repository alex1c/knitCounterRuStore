/**
 * Yarn substitution — length-based replacement skein calculation.
 */

import { uiT } from '@/i18n/runtime';
import { formatWeightG } from '@/units/format';
import {
  applyReservePercent,
  ceilSkeins,
  formatMeters,
  formatSkeinPurchase,
} from './rounding';
import type { CalculatorResult } from './types';
import { requireFiniteResult, requireNonNegative, requirePositive } from './validation';

export type YarnSubstitutionInput = {
  originalSkeinCount?: number;
  originalMetersPerSkein?: number;
  totalRequiredMeters?: number;
  replacementMetersPerSkein: number;
  replacementWeightPerSkeinG?: number;
  reservePercent?: number;
  replacementPricePerSkeinMinor?: number;
};

export type YarnSubstitutionResult = {
  requiredMeters: number;
  withReserveMeters: number;
  skeinsToBuy: number;
  estimatedWeightG: number | null;
  totalCostMinor: number | null;
};

export function calculateYarnSubstitution(
  input: YarnSubstitutionInput
): CalculatorResult<YarnSubstitutionResult> {
  const replacementM = requirePositive(
    input.replacementMetersPerSkein,
    uiT('m0302')
  );
  const reserve = requireNonNegative(input.reservePercent ?? 10, uiT('m0225'));

  let requiredM: number;
  if (input.totalRequiredMeters != null) {
    requiredM = requireNonNegative(input.totalRequiredMeters, uiT('m0428'));
  } else if (
    input.originalSkeinCount != null &&
    input.originalMetersPerSkein != null
  ) {
    const count = requireNonNegative(input.originalSkeinCount, uiT('m0318'));
    const origM = requirePositive(input.originalMetersPerSkein, uiT('m0297'));
    requiredM = requireFiniteResult(count * origM);
  } else {
    throw new Error('Provide totalRequiredMeters or original skein count + meters');
  }

  const withReserve = requireFiniteResult(applyReservePercent(requiredM, reserve));
  const skeins = ceilSkeins(withReserve / replacementM);

  const explanation: string[] = [];
  if (input.originalSkeinCount != null && input.originalMetersPerSkein != null) {
    explanation.push(
      `${input.originalSkeinCount} × ${formatMeters(input.originalMetersPerSkein)} = ${formatMeters(requiredM)}`
    );
  } else {
    explanation.push(uiT('m0516', { p0: formatMeters(requiredM) }));
  }
  explanation.push(uiT('m0627', { p0: reserve, p1: formatMeters(withReserve) }));
  explanation.push(uiT('m0417', { p0: formatMeters(replacementM) }));
  explanation.push(uiT('m0433', { p0: formatSkeinPurchase(skeins) }));

  let estimatedWeight: number | null = null;
  if (input.replacementWeightPerSkeinG != null && input.replacementWeightPerSkeinG > 0) {
    estimatedWeight = skeins * input.replacementWeightPerSkeinG;
    explanation.push(
      uiT('m0551', { p0: formatWeightG(estimatedWeight, 1) })
    );
  }

  let costMinor: number | null = null;
  if (input.replacementPricePerSkeinMinor != null) {
    const price = input.replacementPricePerSkeinMinor;
    if (!Number.isSafeInteger(price) || price < 0) {
      throw new Error(uiT('m0786'));
    }
    costMinor = skeins * price;
    if (!Number.isSafeInteger(costMinor)) throw new Error(uiT('m0689'));
  }

  return {
    value: {
      requiredMeters: requiredM,
      withReserveMeters: withReserve,
      skeinsToBuy: skeins,
      estimatedWeightG: estimatedWeight,
      totalCostMinor: costMinor,
    },
    explanation,
  };
}

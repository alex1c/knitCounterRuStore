/**
 * Enough-yarn check — read-only inventory planning (milliskein integer math).
 */

import { formatNumber } from '@/i18n/format';
import { uiT } from '@/i18n/runtime';
import {
  MILLISKEINS_PER_SKEIN,
  calcTotalLengthM,
  calcTotalWeightG,
  milliskeinsToSkeins,
} from '@/utils/yarnQuantity';
import { applyReservePercent } from './rounding';
import { formatWeightG, formatYarnLengthM } from '@/units/format';
import type { CalculatorResult } from './types';
import { requireFiniteResult, requireNonNegative, requirePositive, CalculatorValidationError } from './validation';

export type YarnAvailabilityInput = {
  /** Stock on hand in milliskeins. */
  stockMilliskeins: number;
  /** Required amount — exactly one mode must be set. */
  requiredMilliskeins?: number;
  requiredGrams?: number;
  requiredMeters?: number;
  weightPerSkeinG?: number | null;
  lengthPerSkeinM?: number | null;
  reservePercent?: number;
};

export type YarnAvailabilityResult = {
  enough: boolean;
  stockMilliskeins: number;
  requiredMilliskeins: number;
  differenceMilliskeins: number;
  stockGrams: number | null;
  requiredGrams: number | null;
  differenceGrams: number | null;
  stockMeters: number | null;
  requiredMeters: number | null;
  differenceMeters: number | null;
};

export function checkYarnAvailability(
  input: YarnAvailabilityInput
): CalculatorResult<YarnAvailabilityResult> {
  const stock = requireNonNegative(input.stockMilliskeins, uiT('m0462'));
  if (!Number.isSafeInteger(stock)) {
    throw new CalculatorValidationError(uiT('m0463'));
  }
  const reserve = requireNonNegative(input.reservePercent ?? 0, uiT('m0225'));
  const weightMetadata = input.weightPerSkeinG == null
    ? null
    : requirePositive(input.weightPerSkeinG, uiT('m0102'));
  const lengthMetadata = input.lengthPerSkeinM == null
    ? null
    : requirePositive(input.lengthPerSkeinM, uiT('m0297'));

  const suppliedModes = [
    input.requiredMilliskeins,
    input.requiredGrams,
    input.requiredMeters,
  ].filter((value) => value != null).length;
  if (suppliedModes !== 1) {
    throw new CalculatorValidationError(uiT('m0755'));
  }

  let requiredMs: number;
  const explanation: string[] = [];

  if (input.requiredMilliskeins != null) {
    const required = requireNonNegative(input.requiredMilliskeins, uiT('m0438'));
    if (!Number.isSafeInteger(required)) {
      throw new CalculatorValidationError(uiT('m0272'));
    }
    requiredMs = Math.round(requireFiniteResult(applyReservePercent(required, reserve)));
    explanation.push(
      uiT('m0437', { p0: formatSkeins(input.requiredMilliskeins), p1: 1 + reserve / 100, p2: formatSkeins(requiredMs) })
    );
  } else if (input.requiredGrams != null) {
    const requiredGrams = requireNonNegative(input.requiredGrams, uiT('m0444'));
    const weightValue = weightMetadata;
    if (weightValue == null) {
      throw new CalculatorValidationError(
        uiT('m0745')
      );
    }
    const weight = requirePositive(weightValue, uiT('m0102'));
    const withReserve = applyReservePercent(requiredGrams, reserve);
    const skeins = withReserve / weight;
    requiredMs = Math.round(requireFiniteResult(skeins * MILLISKEINS_PER_SKEIN));
    explanation.push(
      uiT('m0036', { p0: formatWeightG(input.requiredGrams, 1), p1: 1 + reserve / 100, p2: formatWeightG(withReserve, 1) }),
      `≈ ${formatSkeins(requiredMs)}`
    );
  } else if (input.requiredMeters != null) {
    const requiredMeters = requireNonNegative(input.requiredMeters, uiT('m0428'));
    const lengthValue = lengthMetadata;
    if (lengthValue == null) {
      throw new CalculatorValidationError(
        uiT('m0749')
      );
    }
    const length = requirePositive(lengthValue, uiT('m0297'));
    const withReserve = applyReservePercent(requiredMeters, reserve);
    const skeins = withReserve / length;
    requiredMs = Math.round(requireFiniteResult(skeins * MILLISKEINS_PER_SKEIN));
    explanation.push(
      uiT('m0037', { p0: formatYarnLengthM(input.requiredMeters, 1), p1: 1 + reserve / 100, p2: formatYarnLengthM(withReserve, 1) }),
      `≈ ${formatSkeins(requiredMs)}`
    );
  } else {
    throw new CalculatorValidationError(uiT('m0754'));
  }

  if (!Number.isSafeInteger(requiredMs)) {
    throw new CalculatorValidationError(uiT('m0439'));
  }
  const diff = stock - requiredMs;
  if (!Number.isSafeInteger(diff)) {
    throw new CalculatorValidationError(uiT('m0588'));
  }
  const enough = diff >= 0;

  explanation.push(uiT('m0088', { p0: formatSkeins(stock) }));
  explanation.push(enough ? uiT('m0778') : uiT('m0381'));
  if (enough) {
    explanation.push(uiT('m0460', { p0: formatSkeins(diff) }));
  } else {
    explanation.push(uiT('m0382', { p0: formatSkeins(Math.abs(diff)) }));
  }

  const weight = weightMetadata;
  const length = lengthMetadata;

  return {
    value: {
      enough,
      stockMilliskeins: stock,
      requiredMilliskeins: requiredMs,
      differenceMilliskeins: diff,
      stockGrams: calcTotalWeightG(stock, weight),
      requiredGrams:
        weight != null
          ? Math.round((requiredMs / MILLISKEINS_PER_SKEIN) * weight)
          : null,
      differenceGrams:
        weight != null
          ? (calcTotalWeightG(stock, weight) ?? 0) -
            Math.round((requiredMs / MILLISKEINS_PER_SKEIN) * weight)
          : null,
      stockMeters: calcTotalLengthM(stock, length),
      requiredMeters:
        length != null
          ? Math.round((requiredMs / MILLISKEINS_PER_SKEIN) * length)
          : null,
      differenceMeters:
        length != null
          ? (calcTotalLengthM(stock, length) ?? 0) -
            Math.round((requiredMs / MILLISKEINS_PER_SKEIN) * length)
          : null,
    },
    explanation,
  };
}

function formatSkeins(milliskeins: number): string {
  return `${formatNumber(milliskeinsToSkeins(milliskeins), 1)}${uiT('m0008')}`;
}

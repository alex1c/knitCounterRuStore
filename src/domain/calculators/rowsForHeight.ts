/**
 * Rows for height calculator.
 */

import { formatNumber } from '@/i18n/format';
import { uiT } from '@/i18n/runtime';
import { adjustForPatternRepeat } from './repeatAdjust';
import {
  activeLengthUnitLabel,
  formatCm,
  formatCountPerActiveLength,
  roundToNearestInt,
} from './rounding';
import type { CalculatorResult } from './types';
import { requireFiniteResult, requirePositive } from './validation';

export type RowsForHeightInput = {
  gaugeRows: number;
  gaugeHeightCm: number;
  desiredHeightCm: number;
  rowRepeatSize?: number;
};

export function calculateRowsForHeight(
  input: RowsForHeightInput
): CalculatorResult<{ theoreticalRows: number; recommendedRows: number }> {
  const gaugeRows = requirePositive(input.gaugeRows, uiT('m0625'));
  const gaugeHeight = requirePositive(input.gaugeHeightCm, uiT('m0140'));
  const desiredHeight = requirePositive(input.desiredHeightCm, uiT('m0426'));

  const raw = requireFiniteResult(desiredHeight * gaugeRows / gaugeHeight);
  const theoretical = raw;
  const rounded = roundToNearestInt(raw);

  const density = formatCountPerActiveLength(gaugeRows, gaugeHeight);
  const explanation: string[] = [
    uiT('m0034', {
      p0: gaugeRows,
      p1: formatCm(gaugeHeight),
      p2: density,
      p3: activeLengthUnitLabel(),
    }),
    uiT('m0026', {
      p0: formatCm(desiredHeight),
      p1: density,
      p2: formatNumber(theoretical, 2),
    }),
  ];

  let recommended = rounded;
  if (input.rowRepeatSize != null) {
    const repeat = adjustForPatternRepeat({
      rawBodyCount: theoretical,
      repeatSize: input.rowRepeatSize,
      fixedOffset: 0,
      bodyCountToCm: (rows) => (rows * gaugeHeight) / gaugeRows,
    });
    recommended = repeat.recommendedCount;
    explanation.push(...repeat.explanation);
  } else {
    explanation.push(uiT('m0615', { p0: rounded }));
  }

  return {
    value: { theoreticalRows: theoretical, recommendedRows: recommended },
    explanation,
  };
}

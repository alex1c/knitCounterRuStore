/**
 * Finished size from stitch/row counts (inverse gauge calculation).
 */

import { uiT } from '@/i18n/runtime';
import { formatCm } from './rounding';
import type { CalculatorResult } from './types';
import { requireFiniteResult, requirePositive } from './validation';

export type FinishedSizeInput = {
  stitchCount: number;
  rowCount?: number;
  gaugeStitches: number;
  gaugeRows?: number;
  gaugeWidthCm: number;
  gaugeHeightCm?: number;
};

export type FinishedSizeResult = {
  widthCm: number;
  heightCm: number | null;
};

export function calculateFinishedSize(
  input: FinishedSizeInput
): CalculatorResult<FinishedSizeResult> {
  const stitches = requirePositive(input.stitchCount, uiT('m0277'));
  const gaugeStitches = requirePositive(input.gaugeStitches, uiT('m0503'));
  const gaugeWidth = requirePositive(input.gaugeWidthCm, uiT('m0809'));

  const widthCm = requireFiniteResult((stitches * gaugeWidth) / gaugeStitches);
  const explanation: string[] = [
    uiT('m0055', { p0: stitches, p1: formatCm(gaugeWidth), p2: gaugeStitches, p3: formatCm(widthCm) }),
  ];

  let heightCm: number | null = null;
  if (input.rowCount != null) {
    if (input.gaugeRows == null || input.gaugeHeightCm == null) {
      throw new Error(uiT('m0169'));
    }
    const rows = requirePositive(input.rowCount, uiT('m0278'));
    const gaugeRows = requirePositive(input.gaugeRows, uiT('m0625'));
    const gaugeHeight = requirePositive(input.gaugeHeightCm, uiT('m0140'));
    heightCm = requireFiniteResult((rows * gaugeHeight) / gaugeRows);
    explanation.push(
      uiT('m0051', { p0: rows, p1: formatCm(gaugeHeight), p2: gaugeRows, p3: formatCm(heightCm) })
    );
  }

  return {
    value: { widthCm, heightCm },
    explanation,
  };
}

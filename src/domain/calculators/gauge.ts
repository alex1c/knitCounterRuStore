/**
 * Gauge density calculator — normalizes to stitches/rows per 10 cm.
 */

import { formatNumber } from '@/i18n/format';
import { uiT } from '@/i18n/runtime';
import { formatGaugePer10 } from './rounding';
import type { CalculatorResult } from './types';
import { requireFiniteResult, requirePositive } from './validation';

export type GaugeInput = {
  sampleWidthCm: number;
  sampleHeightCm: number;
  stitchesCounted: number;
  rowsCounted: number;
};

export type GaugeResult = {
  stitchesPer10Cm: number;
  rowsPer10Cm: number;
  stitchesPerCm: number;
  rowsPerCm: number;
};

export function calculateGauge(input: GaugeInput): CalculatorResult<GaugeResult> {
  const width = requirePositive(input.sampleWidthCm, uiT('m0809'));
  const height = requirePositive(input.sampleHeightCm, uiT('m0140'));
  const stitches = requirePositive(input.stitchesCounted, uiT('m0501'));
  const rows = requirePositive(input.rowsCounted, uiT('m0622'));

  const stitchesPerCm = requireFiniteResult(stitches / width);
  const rowsPerCm = requireFiniteResult(rows / height);
  const stitchesPer10 = requireFiniteResult(stitchesPerCm * 10);
  const rowsPer10 = requireFiniteResult(rowsPerCm * 10);

  const explanation: string[] = [
    uiT('m0054', { p0: stitches, p1: formatNumber(width, 2), p2: formatGaugePer10(stitchesPer10, 'петель') }),
    uiT('m0050', { p0: rows, p1: formatNumber(height, 2), p2: formatGaugePer10(rowsPer10, 'рядов') }),
  ];

  return {
    value: {
      stitchesPer10Cm: stitchesPer10,
      rowsPer10Cm: rowsPer10,
      stitchesPerCm,
      rowsPerCm,
    },
    explanation,
  };
}

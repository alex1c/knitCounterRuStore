/**
 * Stitches for width calculator.
 *
 * Formula: desiredWidth × gaugeStitches / gaugeWidth
 * Repeat applies to body; edge stitches added after.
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

export type StitchesForWidthInput = {
  gaugeStitches: number;
  gaugeWidthCm: number;
  desiredWidthCm: number;
  edgeStitches?: number;
  repeatSize?: number;
  repeatFixed?: number;
};

export type StitchesForWidthResult = {
  theoreticalBodyStitches: number;
  recommendedBodyStitches: number;
  totalStitches: number;
  edgeStitches: number;
  repeatCandidates?: ReturnType<typeof adjustForPatternRepeat>['candidates'];
};

export function calculateStitchesForWidth(
  input: StitchesForWidthInput
): CalculatorResult<StitchesForWidthResult> {
  const gaugeStitches = requirePositive(input.gaugeStitches, uiT('m0503'));
  const gaugeWidth = requirePositive(input.gaugeWidthCm, uiT('m0809'));
  const desiredWidth = requirePositive(input.desiredWidthCm, uiT('m0429'));
  const edge = input.edgeStitches ?? 0;
  if (!Number.isInteger(edge) || edge < 0) {
    throw new Error('edgeStitches must be a non-negative integer');
  }

  const raw = requireFiniteResult(desiredWidth * gaugeStitches / gaugeWidth);
  const theoreticalBody = raw;
  const roundedBody = roundToNearestInt(raw);

  // Density uses the same length unit as formatCm so imperial lines stay consistent.
  const density = formatCountPerActiveLength(gaugeStitches, gaugeWidth);
  const explanation: string[] = [
    uiT('m0035', {
      p0: gaugeStitches,
      p1: formatCm(gaugeWidth),
      p2: density,
      p3: activeLengthUnitLabel(),
    }),
    uiT('m0027', {
      p0: formatCm(desiredWidth),
      p1: density,
      p2: formatNumber(theoreticalBody, 2),
    }),
  ];

  let recommendedBody = roundedBody;
  let repeatCandidates: StitchesForWidthResult['repeatCandidates'];

  if (input.repeatSize != null) {
    const repeat = adjustForPatternRepeat({
      rawBodyCount: theoreticalBody,
      repeatSize: input.repeatSize,
      fixedOffset: input.repeatFixed ?? 0,
      bodyCountToCm: (body) => (body * gaugeWidth) / gaugeStitches,
    });
    recommendedBody = repeat.recommendedCount;
    repeatCandidates = repeat.candidates;
    explanation.push(...repeat.explanation);
  } else {
    explanation.push(uiT('m0616', { p0: roundedBody }));
  }

  const total = recommendedBody + edge;
  if (edge > 0) {
    explanation.push(uiT('m0047', { p0: recommendedBody, p1: edge, p2: total }));
  }

  return {
    value: {
      theoreticalBodyStitches: theoreticalBody,
      recommendedBodyStitches: recommendedBody,
      totalStitches: total,
      edgeStitches: edge,
      repeatCandidates,
    },
    explanation,
  };
}


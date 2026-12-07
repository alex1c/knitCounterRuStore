/**
 * Pattern repeat adjustment for body stitch/row counts.
 *
 * Convention: repeat applies to body fabric only; edge stitches are added afterward.
 * Valid body count = repeat × n + fixedOffset (n ≥ 0, result > 0).
 */

import { uiT } from '@/i18n/runtime';
import type { RepeatCandidate } from './types';
import { requirePositiveInt } from './validation';
import { formatLengthCm } from './rounding';

export type RepeatAdjustInput = {
  rawBodyCount: number;
  repeatSize: number;
  fixedOffset?: number;
  /** Converts body stitch count to width cm (for candidate display). */
  bodyCountToCm?: (bodyCount: number) => number;
};

export type RepeatAdjustResult = {
  rawBodyCount: number;
  candidates: RepeatCandidate[];
  recommendedCount: number;
  explanation: string[];
};

/** Finds nearest valid repeat counts around raw body value. */
export function adjustForPatternRepeat(input: RepeatAdjustInput): RepeatAdjustResult {
  const repeat = requirePositiveInt(input.repeatSize, uiT('m0589'));
  const fixed = input.fixedOffset ?? 0;
  if (!Number.isSafeInteger(fixed) || fixed < 0 || fixed >= repeat) {
    throw new Error(uiT('m0192'));
  }
  if (!Number.isFinite(input.rawBodyCount) || input.rawBodyCount <= 0) {
    throw new Error(uiT('m0600'));
  }

  const raw = input.rawBodyCount;
  const explanation: string[] = [];

  const lowerN = Math.floor((raw - fixed) / repeat);
  const upperN = lowerN + 1;

  const validCounts = new Set<number>();
  for (const n of [lowerN, upperN]) {
    if (n < 0) continue;
    const count = n * repeat + fixed;
    if (count > 0) validCounts.add(count);
  }

  const sorted = [...validCounts].sort((a, b) => a - b);
  const candidates: RepeatCandidate[] = sorted.map((count) => {
    const dist = Math.abs(count - raw);
    return {
      count,
      dimensionCm: input.bodyCountToCm?.(count) ?? null,
      isClosest: false,
      _dist: dist,
    } as RepeatCandidate & { _dist: number };
  });

  if (candidates.length === 0) {
    return {
      rawBodyCount: raw,
      candidates: [],
      recommendedCount: raw,
      explanation: [uiT('m0518', { p0: raw })],
    };
  }

  const minDist = Math.min(...candidates.map((c) => (c as RepeatCandidate & { _dist: number })._dist));
  let closest = candidates.filter((c) => (c as RepeatCandidate & { _dist: number })._dist === minDist);
  if (closest.length > 1) {
    closest = [closest.reduce((best, c) => (c.count >= raw ? c : best))];
  }
  closest[0].isClosest = true;
  const recommendedCount = closest[0].count;

  explanation.push(uiT('m0518', { p0: raw }));
  if (fixed > 0) {
    explanation.push(uiT('m0594', { p0: repeat, p1: fixed }));
  } else {
    explanation.push(uiT('m0593', { p0: repeat }));
  }

  for (const c of candidates) {
    const widthPart = c.dimensionCm != null ? uiT('units.dimensionHint', { p0: formatLengthCm(c.dimensionCm, 1) }) : '';
    const mark = c.isClosest ? uiT('m0007') : '';
    explanation.push(uiT('m0096', { p0: c.count, p1: widthPart, p2: mark }));
  }

  return {
    rawBodyCount: raw,
    candidates: candidates.map(({ count, dimensionCm, isClosest }) => ({
      count,
      dimensionCm,
      isClosest,
    })),
    recommendedCount,
    explanation,
  };
}

/**
 * Even distribution of increases/decreases across a row.
 *
 * Spreads `actionCount` actions across `stitchCount` stitches so gap sizes
 * differ by at most 1 (Bresenham-style integer distribution).
 */

import { uiT } from '@/i18n/runtime';
import type { CalculatorResult } from './types';
import { requirePositiveInt } from './validation';

export type DistributionSegment = {
  interval: number;
  count: number;
};

export type DistributeChangesInput = {
  currentStitches: number;
  targetStitches: number;
};

export type DistributeChangesResult = {
  actionCount: number;
  isIncrease: boolean;
  segments: DistributionSegment[];
  instruction: string;
  warning: string | null;
};

export function distributeIncreasesDecreases(
  input: DistributeChangesInput
): CalculatorResult<DistributeChangesResult> {
  const current = requirePositiveInt(input.currentStitches, uiT('m0712'));
  const target = requirePositiveInt(input.targetStitches, uiT('m0443'));

  if (current === target) {
    return {
      value: {
        actionCount: 0,
        isIncrease: false,
        segments: [],
        instruction: uiT('m0237'),
        warning: null,
      },
      explanation: [uiT('m0709')],
    };
  }

  const isIncrease = target > current;
  const actionCount = Math.abs(target - current);
  let warning: string | null = null;

  const impossibleStandardDecrease = !isIncrease && actionCount > Math.floor(current / 2);
  if (actionCount > current || impossibleStandardDecrease) {
    warning =
      uiT('m0403');
  }

  const segments = warning ? [] : buildSegments(current, actionCount);
  const verb = isIncrease ? uiT('m0542') : uiT('m0721');
  const instruction = formatInstruction(verb, actionCount, segments);

  const explanation: string[] = [
    uiT('m0022', { p0: current, p1: target, p2: isIncrease ? '+' : '−', p3: actionCount }),
    instruction,
  ];
  if (warning) explanation.push(warning);

  return {
    value: {
      actionCount,
      isIncrease,
      segments,
      instruction,
      warning,
    },
    explanation,
  };
}

function buildSegments(stitchCount: number, actionCount: number): DistributionSegment[] {
  if (actionCount === 0) return [];

  const base = Math.floor(stitchCount / actionCount);
  const remainder = stitchCount % actionCount;

  const segments: DistributionSegment[] = [];
  const addSegment = (interval: number, count: number) => {
    const existing = segments.find((s) => s.interval === interval);
    if (existing) existing.count += count;
    else segments.push({ interval, count });
  };

  if (remainder > 0) {
    addSegment(base + 1, remainder);
  }
  if (actionCount - remainder > 0) {
    addSegment(base, actionCount - remainder);
  }

  return segments.sort((a, b) => b.interval - a.interval);
}

function formatInstruction(
  verb: string,
  actionCount: number,
  segments: DistributionSegment[]
): string {
  if (actionCount === 0) return uiT('m0237');
  if (segments.length === 0) {
    return uiT('m0056', { p0: verb, p1: actionCount });
  }

  if (actionCount === 1) {
    return uiT('m0058', { p0: verb });
  }

  const parts = segments.map((s) => uiT('m0052', { p0: s.count, p1: intervalWord(s.count), p2: s.interval, p3: petleyWord(s.interval) }));
  const meaning = verb === uiT('m0721')
    ? uiT('m0259')
    : uiT('m0535');
  return uiT('m0057', { p0: verb, p1: actionCount, p2: parts.join(uiT('join.and')), p3: meaning });
}

function intervalWord(count: number): string {
  return count === 1 ? uiT('m0764') : count >= 2 && count <= 4 ? uiT('m0762') : uiT('m0763');
}

function petleyWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return uiT('m0505');
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return uiT('m0500');
  return uiT('m0497');
}

/** Validates target >= 1 for stitch counts. */
export function validateStitchTargets(current: number, target: number): void {
  requirePositiveInt(current, uiT('m0712'));
  requirePositiveInt(target, uiT('m0443'));
}

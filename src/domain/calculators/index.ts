/**
 * Knitting calculator domain engines — pure functions, no UI dependencies.
 */

import { uiT } from '@/i18n/runtime';
export * from './types';
export * from './validation';
export * from './rounding';
export * from './repeatAdjust';
export * from './stitchesForWidth';
export * from './rowsForHeight';
export * from './finishedSize';
export * from './gauge';
export * from './yarnRequirement';
export * from './yarnSubstitution';
export * from './distributeChanges';
export * from './yarnAvailability';

export function getCalculatorRoutes() {
  return [
    { id: 'stitches-width', title: uiT('m0504'), href: '/calculators/stitches-width' },
    { id: 'rows-height', title: uiT('m0626'), href: '/calculators/rows-height' },
    { id: 'finished-size', title: uiT('m0587'), href: '/calculators/finished-size' },
    { id: 'gauge', title: uiT('m0509'), href: '/calculators/gauge' },
    { id: 'yarn-required', title: uiT('m0654'), href: '/calculators/yarn-required' },
    { id: 'yarn-substitution', title: uiT('m0215'), href: '/calculators/yarn-substitution' },
    { id: 'increases-decreases', title: uiT('m0544'), href: '/calculators/increases-decreases' },
    { id: 'yarn-enough', title: uiT('m0779'), href: '/calculators/yarn-enough' },
  ] as const;
}

export const CALCULATOR_ROUTES = getCalculatorRoutes();

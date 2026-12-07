/**
 * Calculator input validation — throws user-friendly Russian messages.
 */

import { uiT } from '@/i18n/runtime';
export class CalculatorValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalculatorValidationError';
  }
}

/** Requires a finite number strictly greater than zero. */
export function requirePositive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new CalculatorValidationError(uiT('m0038', { p0: label }));
  }
  return value;
}

/** Requires a finite number greater than or equal to zero. */
export function requireNonNegative(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new CalculatorValidationError(uiT('m0040', { p0: label }));
  }
  return value;
}

/** Requires integer >= min (default 1). */
export function requirePositiveInt(value: number, label: string, min = 1): number {
  if (!Number.isSafeInteger(value) || value < min) {
    throw new CalculatorValidationError(uiT('m0039', { p0: label, p1: min }));
  }
  return value;
}

/** Rejects overflow/underflow results before they reach UI formatting or persistence. */
export function requireFiniteResult(value: number, label = uiT('m0613')): number {
  if (!Number.isFinite(value)) {
    throw new CalculatorValidationError(uiT('m0041', { p0: label }));
  }
  return value;
}

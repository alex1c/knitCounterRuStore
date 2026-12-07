/**
 * Hook to run calculator with validation error handling.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { useCallback, useState } from 'react';

import { CalculatorValidationError } from '@/domain/calculators/validation';
import { Analytics } from '@/services/AnalyticsService';
import { InterstitialAdService } from '@/services/InterstitialAdService';
import { finalizeNumber } from '@/utils/numeric';

export function useCalculatorRunner<T>(calculatorType?: string) {
  const { locale, unitSystem } = useOptionalI18n();
  const [result, setResult] = useState<T | null>(null);
  const [explanation, setExplanation] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [resultLocale, setResultLocale] = useState(locale);
  const [resultUnits, setResultUnits] = useState(unitSystem);
  const stale = resultLocale !== locale || resultUnits !== unitSystem;

  const run = useCallback((fn: () => { value: T; explanation: string[] }) => {
    try {
      setError(null);
      const out = fn();
      setResult(out.value);
      setExplanation(out.explanation);
      setResultLocale(locale);
      setResultUnits(unitSystem);
      // Monetization/analytics after result is already applied — never delay UI
      if (calculatorType) {
        Analytics.calculatorCalculated(calculatorType);
      }
      void InterstitialAdService.onSuccessfulCalculation();
    } catch (err) {
      setResult(null);
      setExplanation([]);
      setResultLocale(locale);
      setResultUnits(unitSystem);
      if (err instanceof CalculatorValidationError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(uiT('m0374'));
      }
    }
  }, [calculatorType, locale, unitSystem]);

  const clear = useCallback(() => {
    setResult(null);
    setExplanation([]);
    setError(null);
  }, []);

  // Explanation strings are generated at calculate time. Hide stale copy
  // when language or units change so the next result uses the new labels.
  return {
    result: stale ? null : result,
    explanation: stale ? [] : explanation,
    error: stale ? null : error,
    run,
    clear,
  };
}

/** Parses required numeric field from form string. */
export function parseRequiredNumber(input: string, label: string): number {
  const value = finalizeNumber(input);
  if (value == null) {
    throw new CalculatorValidationError(uiT('m0744', { p0: label }));
  }
  return value;
}

/** Parses optional numeric field; empty → undefined. */
export function parseOptionalNumber(input: string): number | undefined {
  if (input.trim() === '') return undefined;
  const value = finalizeNumber(input);
  if (value == null) {
    throw new CalculatorValidationError(uiT('m0399'));
  }
  return value;
}

/** Parses optional non-negative integer; empty → 0. */
export function parseOptionalInt(input: string, fallback = 0): number {
  if (input.trim() === '') return fallback;
  const value = finalizeNumber(input);
  if (value == null || !Number.isInteger(value) || value < 0) {
    throw new CalculatorValidationError(uiT('m0758'));
  }
  return value;
}

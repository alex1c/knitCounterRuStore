/**
 * Calculator — increase/decrease distribution.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  CalculatorLayout,
  CalculatorPrimaryResult,
} from '@/components/calculators/CalculatorLayout';
import { FormField } from '@/components/ui/FormField';
import { distributeIncreasesDecreases } from '@/domain/calculators';
import { parseRequiredNumber, useCalculatorRunner } from '@/hooks/useCalculatorRunner';
import { Analytics } from '@/services/AnalyticsService';

export default function IncreasesDecreasesCalculator() {
  useOptionalI18n();
  const [current, setCurrent] = useState('80');
  const [target, setTarget] = useState('92');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof distributeIncreasesDecreases>['value']
  >('increases_decreases');

  useEffect(() => {
    Analytics.calculatorOpened('increases_decreases');
  }, []);

  useEffect(() => clear(), [clear, current, target]);

  return (
    <CalculatorLayout
      title={uiT('m0544')}
      description={uiT('m0584')}
      onCalculate={() =>
        run(() =>
          distributeIncreasesDecreases({
            currentStitches: parseRequiredNumber(current, uiT('m0711')),
            targetStitches: parseRequiredNumber(target, uiT('m0442')),
          })
        )
      }
      onClear={() => {
        clear();
        setCurrent('80');
        setTarget('92');
      }}
      error={error}
      explanation={explanation}
      result={
        result ? (
          <>
            <CalculatorPrimaryResult text={result.instruction} />
            {result.warning ? <Text>{result.warning}</Text> : null}
          </>
        ) : null
      }
    >
      <FormField label={uiT('m0646')} value={current} onChangeText={setCurrent} keyboardType="numeric" />
      <FormField label={uiT('m0434')} value={target} onChangeText={setTarget} keyboardType="numeric" />
    </CalculatorLayout>
  );
}

/**
 * Calculator — rows for height.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import React, { useEffect, useState } from 'react';

import {
  CalculatorLayout,
  CalculatorPrimaryResult,
} from '@/components/calculators/CalculatorLayout';
import { FormField } from '@/components/ui/FormField';
import { calculateRowsForHeight } from '@/domain/calculators';
import {
  parseOptionalNumber,
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { Analytics } from '@/services/AnalyticsService';

export default function RowsHeightCalculator() {
  useOptionalI18n();
  const [gaugeRows, setGaugeRows] = useState('28');
  const [gaugeHeight, setGaugeHeight] = useState('10');
  const [desiredHeight, setDesiredHeight] = useState('35');
  const [rowRepeat, setRowRepeat] = useState('');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateRowsForHeight>['value']
  >('rows_height');

  useEffect(() => {
    Analytics.calculatorOpened('rows_height');
  }, []);

  useEffect(() => clear(), [clear, gaugeRows, gaugeHeight, desiredHeight, rowRepeat]);

  return (
    <CalculatorLayout
      title={uiT('m0626')}
      description={uiT('m0656')}
      onCalculate={() =>
        run(() =>
          calculateRowsForHeight({
            gaugeRows: parseRequiredNumber(gaugeRows, uiT('m0624')),
            gaugeHeightCm: parseRequiredNumber(gaugeHeight, uiT('m0143')),
            desiredHeightCm: parseRequiredNumber(desiredHeight, uiT('m0440')),
            rowRepeatSize: parseOptionalNumber(rowRepeat),
          })
        )
      }
      onClear={() => {
        clear();
        setGaugeRows('28');
        setGaugeHeight('10');
        setDesiredHeight('35');
        setRowRepeat('');
      }}
      error={error}
      explanation={explanation}
      result={
        result ? (
          <CalculatorPrimaryResult text={uiT('m0048', { p0: result.recommendedRows })} />
        ) : null
      }
    >
      <FormField label={uiT('m0620')} value={gaugeRows} onChangeText={setGaugeRows} keyboardType="numeric" />
      <FormField label={uiT('m0141')} value={gaugeHeight} onChangeText={setGaugeHeight} keyboardType="numeric" />
      <FormField label={uiT('m0427')} value={desiredHeight} onChangeText={setDesiredHeight} keyboardType="numeric" />
      <FormField label={uiT('m0591')} value={rowRepeat} onChangeText={setRowRepeat} keyboardType="numeric" />
    </CalculatorLayout>
  );
}

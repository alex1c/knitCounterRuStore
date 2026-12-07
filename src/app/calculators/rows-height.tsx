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
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { Analytics } from '@/services/AnalyticsService';
import { lengthFieldLabel } from '@/units/format';

export default function RowsHeightCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const [gaugeRows, setGaugeRows] = useState('28');
  const gaugeHeight = useUnitBoundField(10, 'length');
  const desiredHeight = useUnitBoundField(35, 'length');
  const [rowRepeat, setRowRepeat] = useState('');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateRowsForHeight>['value']
  >('rows_height');

  useEffect(() => {
    Analytics.calculatorOpened('rows_height');
  }, []);

  useEffect(
    () => clear(),
    [clear, gaugeRows, gaugeHeight.value, desiredHeight.value, rowRepeat]
  );

  return (
    <CalculatorLayout
      title={uiT('m0626')}
      description={uiT('m0656')}
      onCalculate={() =>
        run(() =>
          calculateRowsForHeight({
            gaugeRows: parseRequiredNumber(gaugeRows, uiT('m0624')),
            gaugeHeightCm: gaugeHeight.requireCanonical(uiT('units.gaugeHeight')),
            desiredHeightCm: desiredHeight.requireCanonical(uiT('units.desiredHeight')),
            rowRepeatSize: parseOptionalNumber(rowRepeat),
          })
        )
      }
      onClear={() => {
        clear();
        setGaugeRows('28');
        gaugeHeight.reset(10);
        desiredHeight.reset(35);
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
      <FormField
        label={lengthFieldLabel(uiT('units.gaugeHeight'), unitSystem)}
        value={gaugeHeight.value}
        onChangeText={gaugeHeight.setValue}
        keyboardType="numeric"
      />
      <FormField
        label={lengthFieldLabel(uiT('units.desiredHeight'), unitSystem)}
        value={desiredHeight.value}
        onChangeText={desiredHeight.setValue}
        keyboardType="numeric"
      />
      <FormField label={uiT('m0591')} value={rowRepeat} onChangeText={setRowRepeat} keyboardType="numeric" />
    </CalculatorLayout>
  );
}

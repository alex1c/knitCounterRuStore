/**
 * Calculator — stitches for width.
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
import { calculateStitchesForWidth } from '@/domain/calculators';
import {
  parseOptionalInt,
  parseOptionalNumber,
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { Analytics } from '@/services/AnalyticsService';
import { lengthFieldLabel } from '@/units/format';

export default function StitchesWidthCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const [gaugeStitches, setGaugeStitches] = useState('20');
  const gaugeWidth = useUnitBoundField(10, 'length');
  const desiredWidth = useUnitBoundField(48, 'length');
  const [edgeStitches, setEdgeStitches] = useState('0');
  const [repeatSize, setRepeatSize] = useState('');
  const [repeatFixed, setRepeatFixed] = useState('0');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateStitchesForWidth>['value']
  >('stitches_width');

  useEffect(() => {
    Analytics.calculatorOpened('stitches_width');
  }, []);

  useEffect(
    () => clear(),
    [
      clear,
      gaugeStitches,
      gaugeWidth.value,
      desiredWidth.value,
      edgeStitches,
      repeatSize,
      repeatFixed,
    ]
  );

  const handleCalculate = () => {
    run(() =>
      calculateStitchesForWidth({
        gaugeStitches: parseRequiredNumber(gaugeStitches, uiT('m0502')),
        gaugeWidthCm: gaugeWidth.requireCanonical(uiT('units.gaugeWidth')),
        desiredWidthCm: desiredWidth.requireCanonical(uiT('units.desiredWidth')),
        edgeStitches: parseOptionalInt(edgeStitches, 0),
        repeatSize: parseOptionalNumber(repeatSize),
        repeatFixed: parseOptionalInt(repeatFixed, 0),
      })
    );
  };

  const handleClear = () => {
    clear();
    setGaugeStitches('20');
    gaugeWidth.reset(10);
    desiredWidth.reset(48);
    setEdgeStitches('0');
    setRepeatSize('');
    setRepeatFixed('0');
  };

  return (
    <CalculatorLayout
      title={uiT('m0504')}
      description={uiT('m0655')}
      onCalculate={handleCalculate}
      onClear={handleClear}
      error={error}
      explanation={explanation}
      result={
        result ? (
          <>
            <CalculatorPrimaryResult text={uiT('m0049', { p0: result.totalStitches })} />
            {result.edgeStitches > 0 ? (
              <Text>
                {uiT('calc.edgeLine', {
                  p0: result.recommendedBodyStitches,
                  p1: result.edgeStitches,
                })}
              </Text>
            ) : null}
          </>
        ) : null
      }
    >
      <FormField label={uiT('m0499')} value={gaugeStitches} onChangeText={setGaugeStitches} keyboardType="numeric" />
      <FormField
        label={lengthFieldLabel(uiT('units.gaugeWidth'), unitSystem)}
        value={gaugeWidth.value}
        onChangeText={gaugeWidth.setValue}
        keyboardType="numeric"
      />
      <FormField
        label={lengthFieldLabel(uiT('units.desiredWidth'), unitSystem)}
        value={desiredWidth.value}
        onChangeText={desiredWidth.setValue}
        keyboardType="numeric"
      />
      <FormField label={uiT('m0287')} value={edgeStitches} onChangeText={setEdgeStitches} keyboardType="numeric" />
      <FormField label={uiT('m0592')} value={repeatSize} onChangeText={setRepeatSize} keyboardType="numeric" placeholder="6" />
      <FormField label={uiT('m0191')} value={repeatFixed} onChangeText={setRepeatFixed} keyboardType="numeric" placeholder="2" />
    </CalculatorLayout>
  );
}

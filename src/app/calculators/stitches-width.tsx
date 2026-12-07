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
import { Analytics } from '@/services/AnalyticsService';

export default function StitchesWidthCalculator() {
  useOptionalI18n();
  const [gaugeStitches, setGaugeStitches] = useState('20');
  const [gaugeWidth, setGaugeWidth] = useState('10');
  const [desiredWidth, setDesiredWidth] = useState('48');
  const [edgeStitches, setEdgeStitches] = useState('0');
  const [repeatSize, setRepeatSize] = useState('');
  const [repeatFixed, setRepeatFixed] = useState('0');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateStitchesForWidth>['value']
  >('stitches_width');

  useEffect(() => {
    Analytics.calculatorOpened('stitches_width');
  }, []);

  useEffect(() => clear(), [clear, gaugeStitches, gaugeWidth, desiredWidth, edgeStitches, repeatSize, repeatFixed]);

  const handleCalculate = () => {
    run(() =>
      calculateStitchesForWidth({
        gaugeStitches: parseRequiredNumber(gaugeStitches, uiT('m0502')),
        gaugeWidthCm: parseRequiredNumber(gaugeWidth, uiT('m0812')),
        desiredWidthCm: parseRequiredNumber(desiredWidth, uiT('m0441')),
        edgeStitches: parseOptionalInt(edgeStitches, 0),
        repeatSize: parseOptionalNumber(repeatSize),
        repeatFixed: parseOptionalInt(repeatFixed, 0),
      })
    );
  };

  const handleClear = () => {
    clear();
    setGaugeStitches('20');
    setGaugeWidth('10');
    setDesiredWidth('48');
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
      <FormField label={uiT('m0810')} value={gaugeWidth} onChangeText={setGaugeWidth} keyboardType="numeric" />
      <FormField label={uiT('m0430')} value={desiredWidth} onChangeText={setDesiredWidth} keyboardType="numeric" />
      <FormField label={uiT('m0287')} value={edgeStitches} onChangeText={setEdgeStitches} keyboardType="numeric" />
      <FormField label={uiT('m0592')} value={repeatSize} onChangeText={setRepeatSize} keyboardType="numeric" placeholder="6" />
      <FormField label={uiT('m0191')} value={repeatFixed} onChangeText={setRepeatFixed} keyboardType="numeric" placeholder="2" />
    </CalculatorLayout>
  );
}

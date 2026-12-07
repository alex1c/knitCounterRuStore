/**
 * Calculator — finished size from stitches/rows.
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
import { calculateFinishedSize } from '@/domain/calculators';
import { formatCm } from '@/domain/calculators/rounding';
import {
  parseOptionalNumber,
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { Analytics } from '@/services/AnalyticsService';

export default function FinishedSizeCalculator() {
  useOptionalI18n();
  const [stitches, setStitches] = useState('96');
  const [rows, setRows] = useState('');
  const [gaugeStitches, setGaugeStitches] = useState('20');
  const [gaugeRows, setGaugeRows] = useState('28');
  const [gaugeWidth, setGaugeWidth] = useState('10');
  const [gaugeHeight, setGaugeHeight] = useState('10');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateFinishedSize>['value']
  >('finished_size');

  useEffect(() => {
    Analytics.calculatorOpened('finished_size');
  }, []);

  useEffect(() => clear(), [clear, stitches, rows, gaugeStitches, gaugeRows, gaugeWidth, gaugeHeight]);

  return (
    <CalculatorLayout
      title={uiT('m0587')}
      description={uiT('m0264')}
      onCalculate={() =>
        run(() =>
          calculateFinishedSize({
            stitchCount: parseRequiredNumber(stitches, uiT('m0500')),
            rowCount: parseOptionalNumber(rows),
            gaugeStitches: parseRequiredNumber(gaugeStitches, uiT('m0502')),
            gaugeRows: parseOptionalNumber(gaugeRows),
            gaugeWidthCm: parseRequiredNumber(gaugeWidth, uiT('m0812')),
            gaugeHeightCm: parseOptionalNumber(gaugeHeight),
          })
        )
      }
      onClear={() => {
        clear();
        setStitches('96');
        setRows('');
        setGaugeStitches('20');
        setGaugeRows('28');
        setGaugeWidth('10');
        setGaugeHeight('10');
      }}
      error={error}
      explanation={explanation}
      result={
        result ? (
          <>
            <CalculatorPrimaryResult text={formatCm(result.widthCm)} />
            {result.heightCm != null ? (
              <Text>{uiT('project.height', { p0: formatCm(result.heightCm) })}</Text>
            ) : null}
          </>
        ) : null
      }
    >
      <FormField label={uiT('m0498')} value={stitches} onChangeText={setStitches} keyboardType="numeric" />
      <FormField label={uiT('m0619')} value={rows} onChangeText={setRows} keyboardType="numeric" />
      <FormField label={uiT('m0499')} value={gaugeStitches} onChangeText={setGaugeStitches} keyboardType="numeric" />
      <FormField label={uiT('m0620')} value={gaugeRows} onChangeText={setGaugeRows} keyboardType="numeric" />
      <FormField label={uiT('m0810')} value={gaugeWidth} onChangeText={setGaugeWidth} keyboardType="numeric" />
      <FormField label={uiT('m0141')} value={gaugeHeight} onChangeText={setGaugeHeight} keyboardType="numeric" />
    </CalculatorLayout>
  );
}

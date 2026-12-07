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
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { Analytics } from '@/services/AnalyticsService';
import { lengthFieldLabel } from '@/units/format';

export default function FinishedSizeCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const [stitches, setStitches] = useState('96');
  const [rows, setRows] = useState('');
  const [gaugeStitches, setGaugeStitches] = useState('20');
  const [gaugeRows, setGaugeRows] = useState('28');
  const gaugeWidth = useUnitBoundField(10, 'length');
  const gaugeHeight = useUnitBoundField(10, 'length');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateFinishedSize>['value']
  >('finished_size');

  useEffect(() => {
    Analytics.calculatorOpened('finished_size');
  }, []);

  useEffect(
    () => clear(),
    [
      clear,
      stitches,
      rows,
      gaugeStitches,
      gaugeRows,
      gaugeWidth.value,
      gaugeHeight.value,
    ]
  );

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
            gaugeWidthCm: gaugeWidth.requireCanonical(uiT('units.gaugeWidth')),
            gaugeHeightCm: gaugeHeight.optionalCanonical(),
          })
        )
      }
      onClear={() => {
        clear();
        setStitches('96');
        setRows('');
        setGaugeStitches('20');
        setGaugeRows('28');
        gaugeWidth.reset(10);
        gaugeHeight.reset(10);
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
      <FormField
        label={lengthFieldLabel(uiT('units.gaugeWidth'), unitSystem)}
        value={gaugeWidth.value}
        onChangeText={gaugeWidth.setValue}
        keyboardType="numeric"
      />
      <FormField
        label={lengthFieldLabel(uiT('units.gaugeHeight'), unitSystem)}
        value={gaugeHeight.value}
        onChangeText={gaugeHeight.setValue}
        keyboardType="numeric"
      />
    </CalculatorLayout>
  );
}

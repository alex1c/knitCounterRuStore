/**
 * Calculator — knitting gauge density.
 */

import { formatNumber } from '@/i18n/format';
import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  CalculatorLayout,
  CalculatorPrimaryResult,
} from '@/components/calculators/CalculatorLayout';
import { FormField } from '@/components/ui/FormField';
import { calculateGauge } from '@/domain/calculators';
import { formatGaugePer10 } from '@/domain/calculators/rounding';
import { parseRequiredNumber, useCalculatorRunner } from '@/hooks/useCalculatorRunner';
import { Analytics } from '@/services/AnalyticsService';

export default function GaugeCalculator() {
  useOptionalI18n();
  const [width, setWidth] = useState('12');
  const [height, setHeight] = useState('12');
  const [stitches, setStitches] = useState('24');
  const [rows, setRows] = useState('33');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateGauge>['value']
  >('gauge');

  useEffect(() => {
    Analytics.calculatorOpened('gauge');
  }, []);

  useEffect(() => clear(), [clear, width, height, stitches, rows]);

  return (
    <CalculatorLayout
      title={uiT('m0509')}
      description={uiT('m0491')}
      onCalculate={() =>
        run(() =>
          calculateGauge({
            sampleWidthCm: parseRequiredNumber(width, uiT('m0811')),
            sampleHeightCm: parseRequiredNumber(height, uiT('m0142')),
            stitchesCounted: parseRequiredNumber(stitches, uiT('m0500')),
            rowsCounted: parseRequiredNumber(rows, uiT('m0621')),
          })
        )
      }
      onClear={() => {
        clear();
        setWidth('12');
        setHeight('12');
        setStitches('24');
        setRows('33');
      }}
      error={error}
      explanation={explanation}
      result={
        result ? (
          <>
            <CalculatorPrimaryResult
              text={formatGaugePer10(result.stitchesPer10Cm, 'stitches')}
            />
            <Text>{formatGaugePer10(result.rowsPer10Cm, 'rows')}</Text>
            <Text style={{ opacity: 0.7 }}>
              {uiT('calc.perCm', {
                p0: formatNumber(result.stitchesPerCm, 2),
                p1: formatNumber(result.rowsPerCm, 2),
              })}
            </Text>
          </>
        ) : null
      }
    >
      <FormField label={uiT('m0810')} value={width} onChangeText={setWidth} keyboardType="numeric" />
      <FormField label={uiT('m0141')} value={height} onChangeText={setHeight} keyboardType="numeric" />
      <FormField label={uiT('m0499')} value={stitches} onChangeText={setStitches} keyboardType="numeric" />
      <FormField label={uiT('m0620')} value={rows} onChangeText={setRows} keyboardType="numeric" />
    </CalculatorLayout>
  );
}

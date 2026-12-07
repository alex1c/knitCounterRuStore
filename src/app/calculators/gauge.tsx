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
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { Analytics } from '@/services/AnalyticsService';
import { CM_PER_INCH } from '@/units/convert';
import { lengthFieldLabel } from '@/units/format';

export default function GaugeCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const width = useUnitBoundField(12, 'length');
  const height = useUnitBoundField(12, 'length');
  const [stitches, setStitches] = useState('24');
  const [rows, setRows] = useState('33');
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateGauge>['value']
  >('gauge');

  useEffect(() => {
    Analytics.calculatorOpened('gauge');
  }, []);

  useEffect(() => clear(), [clear, width.value, height.value, stitches, rows]);

  return (
    <CalculatorLayout
      title={uiT('m0509')}
      description={uiT('m0491')}
      onCalculate={() =>
        run(() =>
          calculateGauge({
            sampleWidthCm: width.requireCanonical(uiT('units.sampleWidth')),
            sampleHeightCm: height.requireCanonical(uiT('units.sampleHeight')),
            stitchesCounted: parseRequiredNumber(stitches, uiT('m0500')),
            rowsCounted: parseRequiredNumber(rows, uiT('m0621')),
          })
        )
      }
      onClear={() => {
        clear();
        width.reset(12);
        height.reset(12);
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
                p0: formatNumber(
                  unitSystem === 'imperial'
                    ? result.stitchesPerCm * CM_PER_INCH
                    : result.stitchesPerCm,
                  2
                ),
                p1: formatNumber(
                  unitSystem === 'imperial'
                    ? result.rowsPerCm * CM_PER_INCH
                    : result.rowsPerCm,
                  2
                ),
                p2: unitSystem === 'imperial' ? uiT('units.in') : uiT('units.cm'),
              })}
            </Text>
          </>
        ) : null
      }
    >
      <FormField
        label={lengthFieldLabel(uiT('units.sampleWidth'), unitSystem)}
        value={width.value}
        onChangeText={width.setValue}
        keyboardType="numeric"
      />
      <FormField
        label={lengthFieldLabel(uiT('units.sampleHeight'), unitSystem)}
        value={height.value}
        onChangeText={height.setValue}
        keyboardType="numeric"
      />
      <FormField label={uiT('m0499')} value={stitches} onChangeText={setStitches} keyboardType="numeric" />
      <FormField label={uiT('m0620')} value={rows} onChangeText={setRows} keyboardType="numeric" />
    </CalculatorLayout>
  );
}

/**
 * Calculator — yarn substitution by length.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';

import {
  CalculatorLayout,
  CalculatorPrimaryResult,
} from '@/components/calculators/CalculatorLayout';
import { ReserveField } from '@/components/calculators/ReserveField';
import { YarnPickerModal } from '@/components/calculators/YarnPickerModal';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { calculateYarnSubstitution } from '@/domain/calculators';
import { formatSkeinPurchase } from '@/domain/calculators/rounding';
import type { Yarn } from '@/domain/types';
import {
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { weightFieldLabel, yarnLengthFieldLabel } from '@/units/format';
import {
  formatMoneyMinor,
  formatStoreMoneyLabel,
  parsePriceToMinor,
} from '@/utils/yarnQuantity';

export default function YarnSubstitutionCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const { yarnRepository } = useDatabase();
  const [origSkeins, setOrigSkeins] = useState('8');
  const origMeters = useUnitBoundField(120, 'yarnLength');
  const replMeters = useUnitBoundField(175, 'yarnLength');
  const replWeight = useUnitBoundField(null, 'weight');
  const [reserve, setReserve] = useState('10');
  const [price, setPrice] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateYarnSubstitution>['value']
  >('yarn_substitution');

  useEffect(() => {
    Analytics.calculatorOpened('yarn_substitution');
  }, []);

  useEffect(
    () => clear(),
    [
      clear,
      origSkeins,
      origMeters.value,
      replMeters.value,
      replWeight.value,
      reserve,
      price,
    ]
  );

  const pickYarn = (yarn: Yarn) => {
    if (yarn.lengthPerSkeinM) replMeters.setFromCanonical(yarn.lengthPerSkeinM);
    if (yarn.weightPerSkeinG) replWeight.setFromCanonical(yarn.weightPerSkeinG);
    if (yarn.purchasePriceMinor != null) {
      setPrice(String(yarn.purchasePriceMinor / 100).replace('.', ','));
    }
  };

  return (
    <>
      <CalculatorLayout
        title={uiT('m0215')}
        description={uiT('m0653')}
        onCalculate={() =>
          run(() =>
            calculateYarnSubstitution({
              originalSkeinCount: parseRequiredNumber(origSkeins, uiT('m0315')),
              // Distinct labels so validation errors name the right field (G2.4.8).
              originalMetersPerSkein: origMeters.requireCanonical(
                uiT('units.originalLengthPerSkein')
              ),
              replacementMetersPerSkein: replMeters.requireCanonical(
                uiT('units.replacementLengthPerSkein')
              ),
              replacementWeightPerSkeinG: replWeight.optionalCanonical(),
              reservePercent: parseRequiredNumber(reserve, uiT('m0224')),
              replacementPricePerSkeinMinor:
                price.trim() === ''
                  ? undefined
                  : parsePriceToMinor(price) ?? undefined,
            })
          )
        }
        onClear={() => {
          clear();
          setOrigSkeins('8');
          origMeters.reset(120);
          replMeters.reset(175);
          replWeight.reset(null);
          setReserve('10');
          setPrice('');
        }}
        error={error}
        explanation={explanation}
        result={
          result ? (
            <>
              <CalculatorPrimaryResult text={formatSkeinPurchase(result.skeinsToBuy)} />
              {result.totalCostMinor != null ? (
                <Text>{uiT('project.cost', { p0: formatMoneyMinor(result.totalCostMinor) })}</Text>
              ) : null}
            </>
          ) : null
        }
      >
        <FormField label={uiT('m0320')} value={origSkeins} onChangeText={setOrigSkeins} keyboardType="numeric" />
        <FormField
          label={yarnLengthFieldLabel(
            uiT('units.originalLengthPerSkein'),
            unitSystem
          )}
          value={origMeters.value}
          onChangeText={origMeters.setValue}
          keyboardType="numeric"
        />
        <Button title={uiT('m0137')} variant="secondary" onPress={() => setPickerVisible(true)} />
        <FormField
          label={yarnLengthFieldLabel(
            uiT('units.replacementLengthPerSkein'),
            unitSystem
          )}
          value={replMeters.value}
          onChangeText={replMeters.setValue}
          keyboardType="numeric"
        />
        <FormField
          label={weightFieldLabel(uiT('units.weightPerSkein'), unitSystem)}
          value={replWeight.value}
          onChangeText={replWeight.setValue}
          keyboardType="numeric"
        />
        <ReserveField value={reserve} onChange={setReserve} />
        <FormField label={formatStoreMoneyLabel('m0788')} value={price} onChangeText={setPrice} keyboardType="numeric" />
      </CalculatorLayout>
      <YarnPickerModal
        visible={pickerVisible}
        yarns={yarnRepository?.listYarns() ?? []}
        onSelect={pickYarn}
        onClose={() => setPickerVisible(false)}
      />
    </>
  );
}

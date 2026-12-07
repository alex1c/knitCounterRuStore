/**
 * Calculator — yarn requirement (grams or meters).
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
import { OptionPicker } from '@/components/ui/OptionPicker';
import { calculateYarnRequirement } from '@/domain/calculators';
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

function modeOptions() {
  return [
    { value: 'grams' as const, label: uiT('m0510') },
    { value: 'meters' as const, label: uiT('m0511') },
  ];
}

type RequirementMode = 'grams' | 'meters';

export default function YarnRequiredCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const { yarnRepository } = useDatabase();
  const [mode, setMode] = useState<RequirementMode>('grams');
  const required = useUnitBoundField(450, mode === 'grams' ? 'weight' : 'yarnLength');
  const weight = useUnitBoundField(100, 'weight');
  const length = useUnitBoundField(null, 'yarnLength');
  const [reserve, setReserve] = useState('10');
  const [price, setPrice] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateYarnRequirement>['value']
  >('yarn_required');

  useEffect(() => {
    Analytics.calculatorOpened('yarn_required');
  }, []);

  useEffect(
    () => clear(),
    [clear, mode, required.value, weight.value, length.value, reserve, price]
  );

  const pickYarn = (yarn: Yarn) => {
    if (yarn.weightPerSkeinG) weight.setFromCanonical(yarn.weightPerSkeinG);
    if (yarn.lengthPerSkeinM) length.setFromCanonical(yarn.lengthPerSkeinM);
    if (yarn.purchasePriceMinor != null) {
      setPrice(String(yarn.purchasePriceMinor / 100).replace('.', ','));
    }
  };

  return (
    <>
      <CalculatorLayout
        title={uiT('m0654')}
        description={uiT('m0599')}
        onCalculate={() =>
          run(() => {
            const reservePercent = parseRequiredNumber(reserve, uiT('m0224'));
            const priceMinor =
              price.trim() === ''
                ? undefined
                : parsePriceToMinor(price) ?? undefined;
            if (mode === 'grams') {
              return calculateYarnRequirement({
                mode: 'grams',
                requiredGrams: required.requireCanonical(uiT('units.requiredWeight')),
                weightPerSkeinG: weight.requireCanonical(uiT('units.weightPerSkein')),
                lengthPerSkeinM: length.optionalCanonical(),
                reservePercent,
                pricePerSkeinMinor: priceMinor,
              });
            }
            const metersPerSkein =
              length.value.trim() !== ''
                ? length.requireCanonical(uiT('units.lengthPerSkein'))
                : weight.requireCanonical(uiT('units.lengthPerSkein'));
            return calculateYarnRequirement({
              mode: 'meters',
              requiredMeters: required.requireCanonical(uiT('units.requiredLength')),
              metersPerSkein,
              reservePercent,
              pricePerSkeinMinor: priceMinor,
            });
          })
        }
        onClear={() => {
          clear();
          required.reset(450);
          weight.reset(100);
          length.reset(null);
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
        <OptionPicker
          label={uiT('m0607')}
          options={modeOptions()}
          value={mode}
          onChange={(value) => {
            setMode(value);
            required.reset(value === 'grams' ? 450 : null);
          }}
        />
        <Button title={uiT('m0136')} variant="secondary" onPress={() => setPickerVisible(true)} />
        <FormField
          label={
            mode === 'grams'
              ? weightFieldLabel(uiT('units.requiredWeight'), unitSystem)
              : yarnLengthFieldLabel(uiT('units.requiredLength'), unitSystem)
          }
          value={required.value}
          onChangeText={required.setValue}
          keyboardType="numeric"
        />
        {mode === 'grams' ? (
          <>
            <FormField
              label={weightFieldLabel(uiT('units.weightPerSkein'), unitSystem)}
              value={weight.value}
              onChangeText={weight.setValue}
              keyboardType="numeric"
            />
            <FormField
              label={yarnLengthFieldLabel(uiT('units.lengthPerSkein'), unitSystem)}
              value={length.value}
              onChangeText={length.setValue}
              keyboardType="numeric"
            />
          </>
        ) : (
          <FormField
            label={yarnLengthFieldLabel(uiT('units.lengthPerSkein'), unitSystem)}
            value={length.value}
            onChangeText={length.setValue}
            keyboardType="numeric"
          />
        )}
        <ReserveField value={reserve} onChange={setReserve} />
        <FormField label={formatStoreMoneyLabel('m0789')} value={price} onChangeText={setPrice} keyboardType="numeric" />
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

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
  parseOptionalNumber,
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { formatMoneyMinor, parsePriceToMinor } from '@/utils/yarnQuantity';

function modeOptions() {
  return [
    { value: 'grams' as const, label: uiT('m0510') },
    { value: 'meters' as const, label: uiT('m0511') },
  ];
}

type RequirementMode = 'grams' | 'meters';

export default function YarnRequiredCalculator() {
  useOptionalI18n();
  const { yarnRepository } = useDatabase();
  const [mode, setMode] = useState<RequirementMode>('grams');
  const [required, setRequired] = useState('450');
  const [weight, setWeight] = useState('100');
  const [length, setLength] = useState('');
  const [reserve, setReserve] = useState('10');
  const [price, setPrice] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateYarnRequirement>['value']
  >('yarn_required');

  useEffect(() => {
    Analytics.calculatorOpened('yarn_required');
  }, []);

  useEffect(() => clear(), [clear, mode, required, weight, length, reserve, price]);

  const pickYarn = (yarn: Yarn) => {
    if (yarn.weightPerSkeinG) setWeight(String(yarn.weightPerSkeinG));
    if (yarn.lengthPerSkeinM) setLength(String(yarn.lengthPerSkeinM));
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
                requiredGrams: parseRequiredNumber(required, uiT('m0100')),
                weightPerSkeinG: parseRequiredNumber(weight, uiT('m0101')),
                lengthPerSkeinM: parseOptionalNumber(length),
                reservePercent,
                pricePerSkeinMinor: priceMinor,
              });
            }
            return calculateYarnRequirement({
              mode: 'meters',
              requiredMeters: parseRequiredNumber(required, uiT('m0168')),
              metersPerSkein: parseRequiredNumber(length || weight, uiT('m0296')),
              reservePercent,
              pricePerSkeinMinor: priceMinor,
            });
          })
        }
        onClear={() => {
          clear();
          setRequired('450');
          setWeight('100');
          setLength('');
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
          onChange={(value) => setMode(value)}
        />
        <Button title={uiT('m0136')} variant="secondary" onPress={() => setPickerVisible(true)} />
        <FormField
          label={mode === 'grams' ? uiT('m0435') : uiT('m0436')}
          value={required}
          onChangeText={setRequired}
          keyboardType="numeric"
        />
        {mode === 'grams' ? (
          <>
            <FormField label={uiT('m0104')} value={weight} onChangeText={setWeight} keyboardType="numeric" />
            <FormField label={uiT('m0300')} value={length} onChangeText={setLength} keyboardType="numeric" />
          </>
        ) : (
          <FormField label={uiT('m0299')} value={length} onChangeText={setLength} keyboardType="numeric" />
        )}
        <ReserveField value={reserve} onChange={setReserve} />
        <FormField label={uiT('m0789')} value={price} onChangeText={setPrice} keyboardType="numeric" />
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

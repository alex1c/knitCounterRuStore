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
  parseOptionalNumber,
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { formatMoneyMinor, parsePriceToMinor } from '@/utils/yarnQuantity';

export default function YarnSubstitutionCalculator() {
  useOptionalI18n();
  const { yarnRepository } = useDatabase();
  const [origSkeins, setOrigSkeins] = useState('8');
  const [origMeters, setOrigMeters] = useState('120');
  const [replMeters, setReplMeters] = useState('175');
  const [replWeight, setReplWeight] = useState('');
  const [reserve, setReserve] = useState('10');
  const [price, setPrice] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof calculateYarnSubstitution>['value']
  >('yarn_substitution');

  useEffect(() => {
    Analytics.calculatorOpened('yarn_substitution');
  }, []);

  useEffect(() => clear(), [clear, origSkeins, origMeters, replMeters, replWeight, reserve, price]);

  const pickYarn = (yarn: Yarn) => {
    if (yarn.lengthPerSkeinM) setReplMeters(String(yarn.lengthPerSkeinM));
    if (yarn.weightPerSkeinG) setReplWeight(String(yarn.weightPerSkeinG));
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
              originalMetersPerSkein: parseRequiredNumber(origMeters, uiT('m0295')),
              replacementMetersPerSkein: parseRequiredNumber(replMeters, uiT('m0301')),
              replacementWeightPerSkeinG: parseOptionalNumber(replWeight),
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
          setOrigMeters('120');
          setReplMeters('175');
          setReplWeight('');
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
        <FormField label={uiT('m0304')} value={origMeters} onChangeText={setOrigMeters} keyboardType="numeric" />
        <Button title={uiT('m0137')} variant="secondary" onPress={() => setPickerVisible(true)} />
        <FormField label={uiT('m0303')} value={replMeters} onChangeText={setReplMeters} keyboardType="numeric" />
        <FormField label={uiT('m0105')} value={replWeight} onChangeText={setReplWeight} keyboardType="numeric" />
        <ReserveField value={reserve} onChange={setReserve} />
        <FormField label={uiT('m0788')} value={price} onChangeText={setPrice} keyboardType="numeric" />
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

/**
 * Calculator — enough yarn check (read-only inventory).
 */

import { formatNumber } from '@/i18n/format';
import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { router, useLocalSearchParams } from 'expo-router';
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
import { checkYarnAvailability } from '@/domain/calculators';
import type { Yarn } from '@/domain/types';
import {
  parseRequiredNumber,
  useCalculatorRunner,
} from '@/hooks/useCalculatorRunner';
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { formatWeightG, formatYarnLengthM, weightFieldLabel, yarnLengthFieldLabel } from '@/units/format';
import { formatYarnTitle } from '@/utils/yarnDisplay';
import { MILLISKEINS_PER_SKEIN } from '@/utils/yarnQuantity';
import { parseSkeinQuantityInput } from '@/domain/yarnValidation';

function unitOptions() {
  return [
    { value: 'skeins' as const, label: uiT('m0316') },
    { value: 'grams' as const, label: uiT('m0151') },
    { value: 'meters' as const, label: uiT('m0306') },
  ];
}

type UnitMode = 'skeins' | 'grams' | 'meters';

function resolveProjectYarnSeed(
  projectId: string | undefined,
  linkId: string | undefined,
  projectYarnRepository: ReturnType<typeof useDatabase>['projectYarnRepository'],
  yarnRepository: ReturnType<typeof useDatabase>['yarnRepository']
): { yarn: Yarn | null; required: string } {
  if (!projectId || !linkId || !projectYarnRepository || !yarnRepository) {
    return { yarn: null, required: '4,3' };
  }
  const link = projectYarnRepository.getLinkById(linkId);
  if (!link || link.projectId !== projectId) return { yarn: null, required: '4,3' };
  const yarn = yarnRepository.getYarnById(link.yarnId);
  if (!yarn) return { yarn: null, required: '4,3' };
  const required =
    link.plannedQuantityMilliskeins != null
      ? String(link.plannedQuantityMilliskeins / MILLISKEINS_PER_SKEIN).replace('.', ',')
      : '4,3';
  return { yarn, required };
}

export default function YarnEnoughCalculator() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const { projectId, linkId } = useLocalSearchParams<{
    projectId?: string;
    linkId?: string;
  }>();
  const { yarnRepository, projectYarnRepository } = useDatabase();
  const seed = resolveProjectYarnSeed(projectId, linkId, projectYarnRepository, yarnRepository);
  const [unit, setUnit] = useState<UnitMode>('skeins');
  const boundKind = unit === 'grams' ? 'weight' : 'yarnLength';
  const requiredField = useUnitBoundField(null, boundKind);
  const [requiredSkeins, setRequiredSkeins] = useState(seed.required);
  const [reserve, setReserve] = useState('0');
  const [selectedYarn, setSelectedYarn] = useState<Yarn | null>(seed.yarn);
  const [pickerVisible, setPickerVisible] = useState(false);
  const { result, explanation, error, run, clear } = useCalculatorRunner<
    ReturnType<typeof checkYarnAvailability>['value']
  >('yarn_enough');

  useEffect(() => {
    Analytics.calculatorOpened('yarn_enough');
  }, []);

  useEffect(
    () => clear(),
    [clear, unit, requiredSkeins, requiredField.value, reserve, selectedYarn]
  );

  const pickYarn = (yarn: Yarn) => {
    clear();
    setSelectedYarn(yarn);
  };

  const savePlanned = () => {
    if (!projectId || !linkId || !projectYarnRepository || !result || !selectedYarn) return;
    try {
      const link = projectYarnRepository.getLinkById(linkId);
      if (!link || link.projectId !== projectId || link.yarnId !== selectedYarn.id) return;
      projectYarnRepository.setPlannedQuantityMilliskeins(
        linkId,
        result.requiredMilliskeins
      );
      router.back();
    } catch {
      // ignore — optional integration
    }
  };

  return (
    <>
      <CalculatorLayout
        title={uiT('m0779')}
        description={uiT('m0553')}
        onCalculate={() => {
          if (!selectedYarn) {
            run(() => {
              throw new Error(uiT('m0130'));
            });
            return;
          }
          run(() => {
            const reservePercent = parseRequiredNumber(reserve, uiT('m0224'));
            const base = {
              stockMilliskeins: selectedYarn.quantityMilliskeins,
              weightPerSkeinG: selectedYarn.weightPerSkeinG,
              lengthPerSkeinM: selectedYarn.lengthPerSkeinM,
              reservePercent,
            };
            if (unit === 'skeins') {
              return checkYarnAvailability({
                ...base,
                requiredMilliskeins: parseSkeinQuantityInput(requiredSkeins),
              });
            }
            if (unit === 'grams') {
              return checkYarnAvailability({
                ...base,
                requiredGrams: requiredField.requireCanonical(uiT('units.requiredWeight')),
              });
            }
            return checkYarnAvailability({
              ...base,
              requiredMeters: requiredField.requireCanonical(uiT('units.requiredLength')),
            });
          });
        }}
        onClear={() => {
          clear();
          setRequiredSkeins('4,3');
          requiredField.reset(null);
          setReserve('0');
          setSelectedYarn(null);
        }}
        error={error}
        explanation={explanation}
        result={
          result ? (
            <>
              <CalculatorPrimaryResult text={result.enough ? uiT('m0778') : uiT('m0383')} />
              {result.differenceGrams != null ? (
                <Text>
                  {result.enough ? uiT('m0459') : uiT('m0381')}: ≈{' '}
                  {formatWeightG(Math.abs(result.differenceGrams), 1)}
                </Text>
              ) : null}
              {result.differenceMeters != null ? (
                <Text>
                  {result.enough ? uiT('m0459') : uiT('m0381')}: ≈{' '}
                  {formatYarnLengthM(Math.abs(result.differenceMeters), 1)}
                </Text>
              ) : null}
              {projectId && linkId && result ? (
                <Button
                  title={uiT('m0676')}
                  variant="secondary"
                  onPress={savePlanned}
                />
              ) : null}
            </>
          ) : null
        }
      >
        <Button title={uiT('m0138')} variant="secondary" onPress={() => setPickerVisible(true)} />
        {selectedYarn ? (
          <Text>
            {uiT('calc.onHandSkeins', {
              p0: formatYarnTitle(selectedYarn),
              p1: formatNumber(
                selectedYarn.quantityMilliskeins / MILLISKEINS_PER_SKEIN,
                1
              ),
            })}
          </Text>
        ) : null}
        <OptionPicker
          label={uiT('m0198')}
          options={unitOptions()}
          value={unit}
          onChange={(value) => {
            clear();
            setUnit(value);
            requiredField.reset(null);
          }}
        />
        {unit === 'skeins' ? (
          <FormField
            label={uiT('m0431')}
            value={requiredSkeins}
            onChangeText={(value) => { clear(); setRequiredSkeins(value); }}
            keyboardType="numeric"
          />
        ) : (
          <FormField
            label={
              unit === 'grams'
                ? weightFieldLabel(uiT('units.requiredWeight'), unitSystem)
                : yarnLengthFieldLabel(uiT('units.requiredLength'), unitSystem)
            }
            value={requiredField.value}
            onChangeText={(value) => { clear(); requiredField.setValue(value); }}
            keyboardType="numeric"
          />
        )}
        <ReserveField value={reserve} onChange={(value) => { clear(); setReserve(value); }} />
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

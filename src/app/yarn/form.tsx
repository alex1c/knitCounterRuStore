/**
 * Create / edit yarn form.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Screen } from '@/components/ui/Screen';
import { parseSkeinQuantityInput } from '@/domain/yarnValidation';
import { useUnitBoundField } from '@/hooks/useUnitBoundField';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { useDatabase } from '@/providers/DatabaseProvider';
import { Analytics } from '@/services/AnalyticsService';
import { colors, spacing, typography } from '@/theme/tokens';
import { weightFieldLabel, yarnLengthFieldLabel } from '@/units/format';
import {
  formatStoreMoneyLabel,
  milliskeinsToSkeins,
  parsePriceToMinor,
} from '@/utils/yarnQuantity';

export default function YarnFormScreen() {
  useOptionalI18n();
  const unitSystem = useUnitSystem();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const { yarnRepository } = useDatabase();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [colorName, setColorName] = useState('');
  const [colorCode, setColorCode] = useState('');
  const [dyeLot, setDyeLot] = useState('');
  const [composition, setComposition] = useState('');
  const weightField = useUnitBoundField(null, 'weight');
  const lengthField = useUnitBoundField(null, 'yarnLength');
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit || !id || !yarnRepository) return;
    const yarn = yarnRepository.getYarnById(id);
    if (!yarn) return;

    queueMicrotask(() => {
      setName(yarn.name);
      setBrand(yarn.brand ?? '');
      setColorName(yarn.colorName ?? '');
      setColorCode(yarn.colorCode ?? '');
      setDyeLot(yarn.dyeLot ?? '');
      setComposition(yarn.composition ?? '');
      weightField.setFromCanonical(yarn.weightPerSkeinG);
      lengthField.setFromCanonical(yarn.lengthPerSkeinM);
      setQuantity(String(milliskeinsToSkeins(yarn.quantityMilliskeins)));
      setPrice(
        yarn.purchasePriceMinor != null
          ? String(yarn.purchasePriceMinor / 100).replace('.', ',')
          : ''
      );
      setNotes(yarn.notes ?? '');
    });
    // Reload only when the edited yarn identity changes. Unit switches
    // reformat the bound fields from their canonical grams/metres.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, id, yarnRepository]);

  const handleSave = () => {
    if (!yarnRepository) return;

    try {
      const quantityMilliskeins = parseSkeinQuantityInput(quantity);
      const weightCanonical = weightField.optionalCanonical() ?? null;
      const lengthCanonical = lengthField.optionalCanonical() ?? null;
      const priceMinor =
        price.trim() === '' ? null : parsePriceToMinor(price);

      if (
        weightCanonical != null &&
        (weightCanonical <= 0 ||
          (unitSystem === 'metric' && !Number.isInteger(weightCanonical)))
      ) {
        throw new Error(uiT('m0103'));
      }
      if (
        lengthCanonical != null &&
        (lengthCanonical <= 0 ||
          (unitSystem === 'metric' && !Number.isInteger(lengthCanonical)))
      ) {
        throw new Error(uiT('m0298'));
      }

      setSaving(true);
      const payload = {
        name,
        brand: brand.trim() || null,
        colorName: colorName.trim() || null,
        colorCode: colorCode.trim() || null,
        dyeLot: dyeLot.trim() || null,
        composition: composition.trim() || null,
        // Integer grams/metres stay the storage boundary after unit conversion.
        weightPerSkeinG:
          weightCanonical != null ? Math.round(weightCanonical) : null,
        lengthPerSkeinM:
          lengthCanonical != null ? Math.round(lengthCanonical) : null,
        quantityMilliskeins,
        purchasePriceMinor: priceMinor,
        notes: notes.trim() || null,
      };

      if (isEdit && id) {
        yarnRepository.updateYarn(id, payload);
      } else {
        yarnRepository.createYarn(payload);
        Analytics.yarnCreated();
      }
      router.back();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : uiT('m0376');
      Alert.alert(uiT('m0484'), message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen banner="yarn">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>
            {isEdit ? uiT('m0606') : uiT('m0416')}
          </Text>

          <FormField
            label={uiT('m0342')}
            required
            value={name}
            onChangeText={setName}
            placeholder="Lanagold, Jeans…"
          />
          <FormField
            label={uiT('m0077')}
            value={brand}
            onChangeText={setBrand}
            placeholder="Alize, YarnArt…"
          />
          <FormField
            label={uiT('m0781')}
            value={colorName}
            onChangeText={setColorName}
            placeholder={uiT('m0346')}
          />
          <FormField
            label={uiT('m0423')}
            value={colorCode}
            onChangeText={setColorCode}
            placeholder="62"
            keyboardType="numeric"
          />
          <FormField
            label={uiT('m0488')}
            value={dyeLot}
            onChangeText={setDyeLot}
            placeholder="1814"
          />
          <FormField
            label={uiT('m0672')}
            value={composition}
            onChangeText={setComposition}
            placeholder={uiT('m0068')}
          />
          <FormField
            label={weightFieldLabel(uiT('units.weightPerSkein'), unitSystem)}
            value={weightField.value}
            onChangeText={weightField.setValue}
            keyboardType="numeric"
          />
          <FormField
            label={yarnLengthFieldLabel(uiT('units.lengthPerSkein'), unitSystem)}
            value={lengthField.value}
            onChangeText={lengthField.setValue}
            keyboardType="numeric"
          />
          <FormField
            label={uiT('m0279')}
            required
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="numeric"
            placeholder="1,5"
          />
          <FormField
            label={formatStoreMoneyLabel('m0788')}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            placeholder="350"
          />
          <FormField
            label={uiT('m0216')}
            value={notes}
            onChangeText={setNotes}
            multiline
            style={styles.notes}
          />

          <View style={styles.actions}>
            <Button title={uiT('m0675')} onPress={handleSave} disabled={saving} />
            <Button title={uiT('m0477')} variant="ghost" onPress={() => router.back()} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { gap: spacing.md, paddingBottom: spacing.xl },
  title: { ...typography.title, color: colors.text },
  notes: { minHeight: 80, textAlignVertical: 'top' },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});

/**
 * Stack layout for knitting calculator screens.
 */

import { useI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import { Stack } from 'expo-router';

export default function CalculatorsLayout() {
  useI18n();
  return (
    <Stack>
      <Stack.Screen name="stitches-width" options={{ title: uiT('m0504') }} />
      <Stack.Screen name="rows-height" options={{ title: uiT('m0626') }} />
      <Stack.Screen name="finished-size" options={{ title: uiT('m0587') }} />
      <Stack.Screen name="gauge" options={{ title: uiT('m0509') }} />
      <Stack.Screen name="yarn-required" options={{ title: uiT('m0654') }} />
      <Stack.Screen name="yarn-substitution" options={{ title: uiT('m0215') }} />
      <Stack.Screen name="increases-decreases" options={{ title: uiT('m0544') }} />
      <Stack.Screen name="yarn-enough" options={{ title: uiT('m0779') }} />
    </Stack>
  );
}

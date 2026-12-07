/**
 * Root layout — theme, database provider, and stack navigation.
 */

import { I18nProvider, useI18n, useOptionalI18n } from '@/i18n/provider';
import { uiT } from '@/i18n/runtime';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  AppState,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import 'react-native-reanimated';

import { bindActivationSettings } from '@/activation/settings';
import { DatabaseProvider, useDatabase } from '@/providers/DatabaseProvider';
import { bootstrapMonetization } from '@/monetization/bootstrap';
import { ConsentHost } from '@/privacy/ConsentHost';
import { InterstitialAdService } from '@/services/InterstitialAdService';
import { bindUsageAnalytics } from '@/services/UsageAnalytics';
import { colors, spacing, typography } from '@/theme/tokens';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      InterstitialAdService.setAppActive(next === 'active');
    });
    return () => {
      sub.remove();
    };
  }, []);

  return (
    <DatabaseProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <DatabaseGate>
          <LocalizedStack />
        </DatabaseGate>
      </ThemeProvider>
    </DatabaseProvider>
  );
}

/** Re-renders navigation titles when the UI language changes. */
function LocalizedStack() {
  useI18n();
  return (
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="project/form"
              options={{ title: uiT('m0556'), presentation: 'modal' }}
            />
            <Stack.Screen
              name="project/[id]"
              options={{ title: uiT('m0556') }}
            />
            <Stack.Screen
              name="project/knit/[id]"
              options={{ headerShown: false, gestureEnabled: false }}
            />
            <Stack.Screen
              name="project/documents/[documentId]"
              options={{ headerShown: false, presentation: 'modal' }}
            />
            <Stack.Screen
              name="project/diary/[id]"
              options={{ title: uiT('m0174') }}
            />
            <Stack.Screen
              name="project/statistics/[id]"
              options={{ title: uiT('m0684') }}
            />
            <Stack.Screen
              name="project/rules/form"
              options={{ title: uiT('m0161'), presentation: 'modal' }}
            />
            <Stack.Screen
              name="yarn/form"
              options={{ title: uiT('m0569'), presentation: 'modal' }}
            />
            <Stack.Screen
              name="yarn/[id]"
              options={{ title: uiT('m0569') }}
            />
            <Stack.Screen
              name="backup"
              options={{ title: uiT('m0608') }}
            />
            <Stack.Screen
              name="privacy"
              options={{ title: uiT('m0282') }}
            />
            <Stack.Screen
              name="guide"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="calculators"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="standards/index"
              options={{ title: uiT('units.standardsTitle') }}
            />
          </Stack>
  );
}

/** Shows loading or error state while the database initializes. */
function DatabaseGate({ children }: { children: React.ReactNode }) {
  const { ready, error, settingsRepository, knittingSessionRepository, dataEpoch } = useDatabase();

  // Bind local settings before the first screen render so skip/resume flags
  // and the first-counter banner gate read persisted values immediately.
  if (ready && settingsRepository) {
    bindActivationSettings(settingsRepository);
    bindUsageAnalytics(settingsRepository);
  }

  // Boot analytics/ads once the local DB is ready
  useEffect(() => {
    if (!ready || !settingsRepository || !knittingSessionRepository) return;
    void bootstrapMonetization(settingsRepository, knittingSessionRepository);
  }, [ready, settingsRepository, knittingSessionRepository]);

  return (
    <I18nProvider settings={settingsRepository} dataEpoch={dataEpoch}>
      {error ? (
        <GateStatus error />
      ) : !ready ? (
        <GateStatus error={false} />
      ) : (
        <>
          {children}
          <ConsentHost />
        </>
      )}
    </I18nProvider>
  );
}

/** Gate copy subscribes so a later language restore updates the message. */
function GateStatus({ error }: { error: boolean }) {
  useOptionalI18n();
  if (error) {
    return (
      <View style={styles.gate}>
        <Text style={styles.gateTitle}>{uiT('m0368')}</Text>
        <Text style={styles.gateMessage}>{uiT('m0493')}</Text>
      </View>
    );
  }
  return (
    <View style={styles.gate}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.gateMessage}>{uiT('m0211')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  gateTitle: {
    ...typography.subtitle,
    color: colors.text,
    textAlign: 'center',
  },
  gateMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

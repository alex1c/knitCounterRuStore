/**
 * Screen shell: SafeAreaView with optional ScrollView, theme padding, and one banner.
 * Banner sits in document flow above the bottom inset / tab bar and never overlays content.
 */

import { useSegments } from 'expo-router';
import React, { type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBanner } from '@/components/ads/AppBanner';
import type { BannerPlacement } from '@/monetization/config';
import { colors, spacing } from '@/theme/tokens';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /** At most one banner; omit on ad-free screens. */
  banner?: BannerPlacement;
  /** Reserve banner height before load so work controls do not jump. */
  reserveBannerSlot?: boolean;
};

/** Standard screen container with safe-area insets and consistent horizontal padding. */
export function Screen({
  children,
  scroll = false,
  style,
  contentStyle,
  banner,
  reserveBannerSlot = false,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const inTabs = segments[0] === '(tabs)';
  // Tab screens already sit above the tab bar; stack screens need the bottom inset.
  const bottomPad = inTabs ? 0 : Math.max(insets.bottom, 0);

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView
      style={[styles.safe, style, bottomPad > 0 ? { paddingBottom: bottomPad } : null]}
      edges={['top', 'left', 'right']}
    >
      {body}
      {banner ? (
        <AppBanner placement={banner} reserveSlot={reserveBannerSlot} />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
});

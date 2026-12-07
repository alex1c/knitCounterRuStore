/**
 * Yarn picker modal for calculators — read-only inventory access.
 */

import { uiT } from '@/i18n/runtime';
import { useOptionalI18n } from '@/i18n/provider';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import type { Yarn } from '@/domain/types';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { formatYarnColorLine, formatYarnTitle } from '@/utils/yarnDisplay';
import { formatSkeinQuantity } from '@/utils/yarnQuantity';

type Props = {
  visible: boolean;
  yarns: Yarn[];
  onSelect: (yarn: Yarn) => void;
  onClose: () => void;
};

export function YarnPickerModal({ visible, yarns, onSelect, onClose }: Props) {
  useOptionalI18n();
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{uiT('m0136')}</Text>
          <ScrollView style={styles.list}>
            {yarns.map((yarn) => (
              <Pressable
                key={yarn.id}
                style={styles.item}
                onPress={() => {
                  onSelect(yarn);
                  onClose();
                }}
              >
                <Text style={styles.itemTitle}>{formatYarnTitle(yarn)}</Text>
                {formatYarnColorLine(yarn) ? (
                  <Text style={styles.meta}>{formatYarnColorLine(yarn)}</Text>
                ) : null}
                <Text style={styles.stock}>
                  {uiT('yarn.onHand', { p0: formatSkeinQuantity(yarn.quantityMilliskeins) })}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Button title={uiT('m0477')} variant="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.lg,
    maxHeight: '70%',
    gap: spacing.md,
  },
  title: { ...typography.subtitle, color: colors.text },
  list: { maxHeight: 320 },
  item: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  itemTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted },
  stock: { ...typography.caption, color: colors.primary },
});

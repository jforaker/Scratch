import React, { useMemo } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  formatSlipLabel,
  isSlipOnPage,
  type MarginSlip,
} from '../../../services/margin';
import { useScrollFix } from '../hooks/useScrollFix';

export function ScratchMargin({
  slips,
  pageText,
  onShowSlip,
  onRemoveSlip,
}: {
  slips: MarginSlip[];
  pageText: string;
  onShowSlip?: (text: string) => void;
  onRemoveSlip: (id: string) => void;
}) {
  const { styles } = useStyles(stylesheet);
  const scrollFix = useScrollFix();
  const onPage = useMemo(
    () => slips.map((slip) => isSlipOnPage(pageText, slip.text)),
    [pageText, slips],
  );

  if (slips.length === 0) return null;

  return (
    <View accessibilityLabel="Margin" style={styles.margin}>
      <Text style={styles.title}>Margin</Text>
      <Text style={styles.caption}>Lifted from this scratch</Text>
      <ScrollView
        onLayout={scrollFix.onLayout}
        style={styles.list}
        contentContainerStyle={scrollFix.style}
        showsVerticalScrollIndicator
      >
        {slips.map((slip, index) => {
          const label = formatSlipLabel(slip.text);
          const present = onPage[index] ?? false;

          return (
            <View key={slip.id} style={styles.row}>
              <TouchableOpacity
                onPress={onShowSlip ? () => onShowSlip(slip.text) : undefined}
                disabled={!onShowSlip}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={
                  present
                    ? `Show in scratch: ${label}`
                    : `No longer on the page: ${label}`
                }
                accessibilityState={{ disabled: !onShowSlip }}
                style={styles.slip}
              >
                <Text
                  numberOfLines={3}
                  style={[styles.slipText, !present && styles.slipMissing]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onRemoveSlip(slip.id)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Remove from margin: ${label}`}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={styles.remove}
              >
                <Text style={styles.removeLabel}>×</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  margin: {
    width: 188,
    borderLeftWidth: theme.layout.hairlineWidth,
    borderLeftColor: theme.colors.separator,
    backgroundColor: theme.colors.editorBackground,
    paddingTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
  },
  title: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sectionFontSize,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  caption: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    lineHeight: 14,
    marginTop: 2,
    marginBottom: theme.spacing.md,
  },
  list: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  slip: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 2,
  },
  slipText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.captionFontSize,
    lineHeight: 16,
  },
  slipMissing: {
    color: theme.colors.textTertiary,
  },
  remove: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeLabel: {
    color: theme.colors.textTertiary,
    fontSize: 14,
    lineHeight: 16,
  },
}));

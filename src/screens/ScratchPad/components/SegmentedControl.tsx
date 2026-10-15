import React from 'react';
import { Text, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { ViewMode } from '../types';
import { Hoverable } from './Hoverable';

export function SegmentedControl({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View style={styles.segmentedControl}>
      {(['text', 'preview'] as const).map((mode) => {
        const isActive = value === mode;
        return (
          <Hoverable
            key={mode}
            onPress={() => {
              if (!isActive) {
                onChange(mode);
              }
            }}
            style={[
              styles.segmentedOption,
              isActive && styles.segmentedOptionActive,
            ]}
            hoveredStyle={!isActive && styles.segmentedOptionHovered}
          >
            <Text
              style={[
                styles.segmentedOptionText,
                isActive && styles.segmentedOptionTextActive,
              ]}
            >
              {mode === 'text' ? 'Text' : 'Preview'}
            </Text>
          </Hoverable>
        );
      })}
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.controlBackground,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  segmentedOption: {
    minWidth: 76,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  segmentedOptionActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  segmentedOptionHovered: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  segmentedOptionText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.toolbarFontSize,
    fontWeight: '500',
  },
  segmentedOptionTextActive: {
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
}));

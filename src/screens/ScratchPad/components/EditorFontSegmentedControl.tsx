import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  EDITOR_FONT_CHOICES,
  type EditorFontChoice,
} from '../../../constants/appearance';

export function EditorFontSegmentedControl({
  value,
  onChange,
}: {
  value: EditorFontChoice;
  onChange: (value: EditorFontChoice) => void;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View style={styles.fontMenu}>
      {EDITOR_FONT_CHOICES.map((choice) => {
        const isActive = value === choice;

        return (
          <TouchableOpacity
            key={choice}
            onPress={() => {
              if (!isActive) {
                onChange(choice);
              }
            }}
            activeOpacity={0.74}
            style={[
              styles.fontMenuOption,
              isActive && styles.fontMenuOptionActive,
            ]}
          >
            <Text
              style={[
                styles.fontMenuOptionText,
                isActive && styles.fontMenuOptionTextActive,
              ]}
            >
              {choice}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  fontMenu: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.controlBackground,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  fontMenuOption: {
    minWidth: 74,
    paddingHorizontal: theme.spacing.sm,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.xs,
  },
  fontMenuOptionActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  fontMenuOptionText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '500',
  },
  fontMenuOptionTextActive: {
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
}));

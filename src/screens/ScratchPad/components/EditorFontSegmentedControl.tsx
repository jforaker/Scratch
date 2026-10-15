import React from 'react';
import { Text, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  EDITOR_FONT_CHOICES,
  type EditorFontChoice,
} from '../../../constants/appearance';
import { Hoverable } from './Hoverable';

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
          <Hoverable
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
            hoveredStyle={!isActive && styles.fontMenuOptionHovered}
          >
            <Text
              style={[
                styles.fontMenuOptionText,
                isActive && styles.fontMenuOptionTextActive,
              ]}
            >
              {choice}
            </Text>
          </Hoverable>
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
  fontMenuOptionHovered: {
    backgroundColor: theme.colors.controlBackgroundActive,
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

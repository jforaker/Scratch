import React from 'react';
import { View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { IconName } from '../types';
import { MenuItem } from './AppControls';

export interface NoteMenuItem {
  label: string;
  icon: IconName;
  onPress: () => void;
  destructive?: boolean;
}

// Dropdown of actions on a note — the currently open scratch in the toolbar,
// or a row in a list pane. The action list and anchor are caller-supplied so
// this stays reusable across both.
export function NoteMenu({
  items,
  anchor = 'left',
  top = 34,
}: {
  items: NoteMenuItem[];
  anchor?: 'left' | 'right';
  top?: number;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View
      style={[
        styles.menu,
        anchor === 'left' ? styles.anchorLeft : styles.anchorRight,
        { top },
      ]}
    >
      {items.map((item) => (
        <MenuItem
          key={item.label}
          label={item.label}
          icon={item.icon}
          destructive={item.destructive}
          onPress={item.onPress}
        />
      ))}
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  menu: {
    position: 'absolute',
    width: 196,
    paddingVertical: 5,
    borderRadius: theme.radius.lg,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackgroundActive,
    shadowColor: theme.colors.shadow,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    zIndex: 45,
  },
  anchorLeft: {
    left: 0,
  },
  anchorRight: {
    right: theme.spacing.md,
  },
}));

import React from 'react';
import { View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { Lucide } from '@react-native-vector-icons/lucide';
import AppButton from '../../../components/AppButton';
import AppIcon from '../../../components/AppIcon';

interface SidebarFooterProps {
  onAddNote: () => void;
}

export default function SidebarFooter({ onAddNote }: SidebarFooterProps) {
  const { styles, theme } = useStyles(stylesheet);

  return (
    <View
      style={[
        styles.sidebarFooter,
        {
          borderTopColor: theme.colors.headerBorder,
          backgroundColor: theme.colors.addButtonBackground,
        },
      ]}
    >
      <AppButton
        onPress={onAddNote}
        borderRadius={theme.radius.md}
        backgroundColor={theme.colors.iconButtonBackground}
        style={styles.addButton}
        pressedOpacity={0.85}
        icon={
          <AppIcon name="add-outline" color={theme.colors.text} size={14} />
        }
      >
        Add Note
      </AppButton>
      <Lucide name="plus" color={theme.colors.text} size={14} />
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  addButton: {
    width: '100%',
  },
  sidebarFooter: {
    borderTopWidth: theme.layout.hairlineWidth,
    padding: 10,
  },
}));

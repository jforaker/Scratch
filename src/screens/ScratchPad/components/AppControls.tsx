import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Hoverable } from './Hoverable';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { IconName } from '../types';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export function ToolbarIconButton({
  label,
  icon,
  onPress,
  disabled = false,
  active = false,
  flipX = false,
}: {
  label: string;
  icon: IconName;
  onPress?: () => void;
  disabled?: boolean;
  active?: boolean;
  flipX?: boolean;
}) {
  const { styles } = useStyles(stylesheet);
  const flipProgress = useSharedValue(flipX ? 1 : 0);

  useEffect(() => {
    flipProgress.value = withTiming(flipX ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [flipProgress, flipX]);

  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 500 },
      { rotateY: `${flipProgress.value * 180}deg` },
    ],
  }));

  return (
    <Hoverable
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.68}
      style={[
        styles.toolbarIconButton,
        active && styles.toolbarIconButtonActive,
        disabled && styles.toolbarIconButtonDisabled,
      ]}
      hoveredStyle={styles.toolbarIconButtonHovered}
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Animated.View style={animatedIconStyle}>
        <AppIcon name={icon} disabled={disabled} />
      </Animated.View>
    </Hoverable>
  );
}

export function MenuItem({
  label,
  icon,
  onPress,
  destructive = false,
  selected = false,
  swatchColor,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  destructive?: boolean;
  selected?: boolean;
  swatchColor?: string;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <Hoverable
      onPress={onPress}
      activeOpacity={0.74}
      style={[styles.menuItem, selected && styles.menuItemSelected]}
      hoveredStyle={!selected && styles.menuItemHovered}
    >
      {swatchColor ? (
        <View
          style={[
            styles.menuItemSwatch,
            {
              backgroundColor: swatchColor,
            },
          ]}
        />
      ) : (
        <AppIcon name={icon} destructive={destructive} />
      )}
      <Text style={[styles.menuItemText, destructive && styles.menuItemDanger]}>
        {label}
      </Text>
      {selected && (
        <Ionicons name="checkmark" size={15} color={styles.iconDefault.color} />
      )}
    </Hoverable>
  );
}

export function AppIcon({
  name,
  disabled = false,
  destructive = false,
}: {
  name: IconName;
  disabled?: boolean;
  destructive?: boolean;
}) {
  const { styles } = useStyles(stylesheet);
  const icon = getIonicon(name);
  const color = destructive
    ? styles.iconDanger.color
    : disabled
      ? styles.iconDisabled.color
      : styles.iconDefault.color;

  return (
    <Ionicons
      name={icon.name}
      size={icon.size}
      color={color}
      style={styles.appIcon}
    />
  );
}

function getIonicon(name: IconName): { name: IoniconName; size: number } {
  switch (name) {
    case 'sidebar-open':
      return { name: 'reader-outline', size: 18 };
    case 'sidebar-close':
      return { name: 'reader-outline', size: 18 };
    case 'settings':
      return { name: 'settings-outline', size: 18 };
    case 'chevron-left':
      return { name: 'chevron-back', size: 20 };
    case 'chevron-right':
      return { name: 'chevron-forward', size: 20 };
    case 'ellipsis':
      return { name: 'ellipsis-horizontal', size: 19 };
    case 'new-scratch':
      return { name: 'create-outline', size: 21 };
    case 'theme':
      return { name: 'contrast-outline', size: 17 };
    case 'clear':
      return { name: 'backspace-outline', size: 17 };
    case 'delete':
      return { name: 'trash-outline', size: 17 };
    case 'shelf':
      return { name: 'bookmark-outline', size: 17 };
    case 'unshelf':
      return { name: 'bookmark', size: 17 };
    case 'archive':
      return { name: 'file-tray-full-outline', size: 17 };
    case 'forgotten':
      return { name: 'moon-outline', size: 17 };
    case 'open':
      return { name: 'open-outline', size: 17 };
    case 'finder':
      return { name: 'folder-open-outline', size: 17 };
    case 'restore':
      return { name: 'arrow-undo-outline', size: 17 };
  }
}

const stylesheet = createStyleSheet((theme) => ({
  toolbarIconButton: {
    width: theme.layout.iconButtonSize,
    height: theme.layout.iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: 'transparent',
  },
  toolbarIconButtonActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  toolbarIconButtonHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  toolbarIconButtonDisabled: {
    opacity: 0.38,
  },
  appIcon: {
    width: 22,
    textAlign: 'center',
  },
  iconDefault: {
    color: theme.colors.textSecondary,
  },
  iconDisabled: {
    color: theme.colors.textTertiary,
  },
  iconDanger: {
    color: theme.colors.destructive,
  },
  menuItem: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.md,
    marginHorizontal: 5,
    paddingHorizontal: theme.spacing.md,
  },
  menuItemSelected: {
    backgroundColor: theme.colors.selectionBackground,
  },
  menuItemHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  menuItemSwatch: {
    width: 12,
    height: 12,
    borderRadius: theme.radius.pill,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  menuItemText: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sidebarFontSize,
  },
  menuItemDanger: {
    color: theme.colors.destructive,
  },
}));

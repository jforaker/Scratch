import React from 'react';
import {
  Pressable,
  StyleProp,
  Text,
  TextStyle,
  ViewStyle,
  type GestureResponderEvent,
} from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';

interface AppButtonProps {
  accessibilityLabel?: string;
  backgroundColor?: string;
  borderRadius?: number;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  onPress?: () => void;
  onPressIn?: (event: GestureResponderEvent) => void;
  pressedOpacity?: number;
  style?: StyleProp<ViewStyle>;
  textColor?: string;
  textStyle?: StyleProp<TextStyle>;
  variant?: 'filled' | 'unstyled';
}

const DEFAULT_PRESSED_OPACITY = 0.9;

export default function AppButton({
  accessibilityLabel,
  backgroundColor,
  borderRadius,
  children,
  icon,
  onPress,
  onPressIn,
  pressedOpacity = DEFAULT_PRESSED_OPACITY,
  style,
  textColor,
  textStyle,
  variant = 'filled',
}: AppButtonProps) {
  const { styles, theme } = useStyles(stylesheet);
  const isUnstyled = variant === 'unstyled';
  const resolvedTextColor = textColor ?? theme.colors.text;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={onPressIn}
      style={({ pressed }) => [
        isUnstyled ? styles.unstyled : styles.button,
        backgroundColor ? { backgroundColor } : null,
        borderRadius != null ? { borderRadius } : null,
        style,
        pressed && { opacity: pressedOpacity },
      ]}
    >
      {icon}
      {React.Children.map(children, (child, index) => {
        if (typeof child === 'string' || typeof child === 'number') {
          return (
            <Text
              key={`text-${index}`}
              style={[styles.text, { color: resolvedTextColor }, textStyle]}
            >
              {child}
            </Text>
          );
        }

        return child;
      })}
    </Pressable>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  button: {
    minHeight: 30,
    paddingHorizontal: theme.spacing.buttonHorizontal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.iconButtonBackground,
    borderRadius: theme.radius.md,
  },
  unstyled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  text: {
    color: theme.colors.text,
    fontFamily: theme.typography.fontFamily,
    fontSize: 13,
    fontWeight: '600',
  },
}));

import React, { useState } from 'react';
import {
  Pressable,
  type AccessibilityRole,
  type AccessibilityState,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

// Drop-in replacement for TouchableOpacity that adds a hover fill on pointer
// platforms (macOS). Hover feedback comes from Pressable's onHoverIn/Out,
// which the react-native-macos fork implements from native mouse tracking, so
// this is a no-op on touch platforms where hover does not exist. Press
// feedback keeps the previous activeOpacity behavior.
export function Hoverable({
  onPress,
  onPressIn,
  onAccessibilityTap,
  disabled = false,
  activeOpacity = 0.72,
  style,
  hoveredStyle,
  accessibilityRole = 'button',
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  children,
}: {
  onPress?: (event: GestureResponderEvent) => void;
  onPressIn?: (event: GestureResponderEvent) => void;
  onAccessibilityTap?: () => void;
  disabled?: boolean;
  activeOpacity?: number;
  style?: StyleProp<ViewStyle>;
  hoveredStyle?: StyleProp<ViewStyle>;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const interactive = !disabled;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      onHoverIn={() => {
        setHovered(true);
      }}
      onHoverOut={() => {
        setHovered(false);
      }}
      onAccessibilityTap={onAccessibilityTap}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      style={[
        style,
        hovered && interactive && hoveredStyle,
        pressed && interactive && { opacity: activeOpacity },
      ]}
    >
      {children}
    </Pressable>
  );
}

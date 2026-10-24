import React, { useEffect, useRef, useState } from 'react';
import Clipboard from '@react-native-clipboard/clipboard';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { Hoverable } from './Hoverable';

export function CopyNoteButton({
  text,
  disabled,
}: {
  text: string;
  disabled: boolean;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const [didCopy, setDidCopy] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDidCopy(false);
    return () => {
      if (resetTimer.current !== null) clearTimeout(resetTimer.current);
    };
  }, [text]);

  const copyNote = () => {
    Clipboard.setString(text);
    setDidCopy(true);
    if (resetTimer.current !== null) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setDidCopy(false), 1000);
  };

  return (
    <Hoverable
      onPress={copyNote}
      disabled={disabled}
      accessibilityLabel={didCopy ? 'Copied note' : 'Copy note'}
      accessibilityHint="Copy all note text to the clipboard"
      accessibilityState={{ disabled }}
      style={[styles.button, disabled && styles.disabled]}
      hoveredStyle={styles.hovered}
    >
      <Ionicons
        name={didCopy ? 'checkmark' : 'copy-outline'}
        size={14}
        color={theme.colors.textTertiary}
      />
    </Hoverable>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  button: {
    width: 28,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.xs,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackground,
  },
  hovered: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  disabled: {
    opacity: 0.4,
  },
}));

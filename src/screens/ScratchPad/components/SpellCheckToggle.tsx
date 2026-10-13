import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  SPELL_CHECK_SHORTCUT_LABEL,
  toggleSpellChecking,
} from '../spellChecking';

export function SpellCheckToggle({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <TouchableOpacity
      onPress={() => onChange(toggleSpellChecking(enabled))}
      activeOpacity={0.74}
      accessibilityRole="button"
      accessibilityLabel={enabled ? 'Spell check on' : 'Spell check off'}
      accessibilityHint={`Shortcut ${SPELL_CHECK_SHORTCUT_LABEL}`}
      accessibilityState={{ checked: enabled }}
      style={[styles.button, enabled && styles.buttonOn]}
    >
      <Text style={[styles.label, enabled && styles.labelOn]}>ABC</Text>
      <Text style={styles.shortcut}>{SPELL_CHECK_SHORTCUT_LABEL}</Text>
    </TouchableOpacity>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  button: {
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.xs,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackground,
  },
  buttonOn: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  label: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '600',
  },
  labelOn: {
    color: theme.colors.textPrimary,
    textDecorationLine: 'underline',
  },
  shortcut: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '500',
  },
}));

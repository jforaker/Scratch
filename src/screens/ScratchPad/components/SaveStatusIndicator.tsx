import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { SaveStatusLabel } from '../saveStatus';

// Pending and saving share a color so each autosave does not flicker.
const palette = {
  light: { saved: '#8A9D8D', busy: '#B29D79', failed: '#B0807C' },
  dark: { saved: '#748879', busy: '#9C896A', failed: '#A07875' },
};

export const SaveStatusIndicator = React.memo(function SaveStatusIndicator({
  label,
  darkMode,
}: {
  label: SaveStatusLabel;
  darkMode: boolean;
}) {
  if (!label) return null;

  const colors = palette[darkMode ? 'dark' : 'light'];
  const color =
    label === 'Save failed'
      ? colors.failed
      : label === 'Unsaved' || label === 'Saving...'
        ? colors.busy
        : colors.saved;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.dot, { backgroundColor: color }]}
    />
  );
});

const styles = StyleSheet.create({
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
});

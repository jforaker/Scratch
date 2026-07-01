import React from 'react';
import { Text, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { ThemeMode } from '../../../constants/theme';
import NativeScratchEditor from '../../../components/NativeScratchEditor';
import NativeScratchPreview from '../../../components/NativeScratchPreview';
import type { Note } from '../../../types/Note';
import type { ViewMode } from '../types';

export function ScratchEditorPane({
  selectedNote,
  viewMode,
  themeMode,
  metadataLabel,
  statusLabel,
  editorResetKey,
  onChangeText,
}: {
  selectedNote: Note | null;
  viewMode: ViewMode;
  themeMode: ThemeMode;
  metadataLabel: string;
  statusLabel: string;
  editorResetKey: number;
  onChangeText: (value: string) => void;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const noteContent = selectedNote?.content ?? '';
  const isDarkMode = themeMode === 'dark';

  return (
    <View style={styles.mainPane}>
      <View style={styles.editorHeader}>
        <Text style={styles.metadataText}>{metadataLabel}</Text>
      </View>

      {viewMode === 'text' ? (
        <NativeScratchEditor
          key={`text-editor-${selectedNote?.id ?? 'empty'}-${editorResetKey}`}
          text={noteContent}
          onChangeText={onChangeText}
          placeholder="Start typing..."
          fontSize={theme.typography.editorFontSize}
          lineHeight={theme.typography.editorLineHeight}
          textInsetHorizontal={theme.spacing.editorX}
          textInsetVertical={theme.spacing.editorY}
          contentMaxWidth={theme.layout.editorReadableWidth}
          darkMode={isDarkMode}
          style={styles.editor}
        />
      ) : (
        <NativeScratchPreview
          key="preview"
          text={noteContent}
          fontSize={theme.typography.previewFontSize}
          lineHeight={theme.typography.previewLineHeight}
          textInsetHorizontal={theme.spacing.editorX}
          textInsetVertical={theme.spacing.lg}
          contentMaxWidth={theme.layout.editorReadableWidth}
          darkMode={isDarkMode}
          style={styles.editor}
        />
      )}

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>{statusLabel}</Text>
        <Text style={styles.statusText}>No Changes</Text>
      </View>
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  mainPane: {
    flex: 1,
    backgroundColor: theme.colors.editorBackground,
  },
  editorHeader: {
    minHeight: 52,
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing.editorX,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.editorBackground,
  },
  metadataText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.metadataFontSize,
    fontWeight: '500',
  },
  editor: {
    flex: 1,
    backgroundColor: theme.colors.editorBackground,
  },
  statusBar: {
    height: theme.layout.statusBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
    backgroundColor: theme.colors.statusBackground,
    paddingHorizontal: theme.spacing.editorX,
  },
  statusText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '500',
  },
}));

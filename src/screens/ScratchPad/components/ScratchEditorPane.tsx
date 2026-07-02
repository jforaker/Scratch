import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { isDarkTheme, type ThemeMode } from '../../../constants/theme';
import NativeScratchEditor from '../../../components/NativeScratchEditor';
import NativeScratchPreview from '../../../components/NativeScratchPreview';
import type { Note } from '../../../types/Note';
import type { ViewMode } from '../types';

const JAKE_TESTING = true;

type EditorFontChoice = 'SF Mono' | 'SF Pro' | 'Quattro';

const EDITOR_FONT_CHOICES: EditorFontChoice[] = [
  'SF Mono',
  'SF Pro',
  'Quattro',
];

// Values understood by the native editor: undefined -> SF Mono (default),
// 'system' -> SF Pro, otherwise a PostScript font name.
const EDITOR_FONT_FAMILIES: Record<EditorFontChoice, string | undefined> = {
  'SF Mono': undefined,
  'SF Pro': 'system',
  Quattro: 'iAWriterQuattroS-Regular',
};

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
  const isDarkMode = isDarkTheme(themeMode);
  const [editorFont, setEditorFont] = useState<EditorFontChoice>('SF Pro');

  return (
    <View style={styles.mainPane}>
      <View style={styles.editorHeader}>
        <Text style={styles.metadataText}>{metadataLabel}</Text>
        {JAKE_TESTING && (
          <View style={styles.fontMenu}>
            {EDITOR_FONT_CHOICES.map((choice) => {
              const isActive = editorFont === choice;
              return (
                <TouchableOpacity
                  key={choice}
                  onPress={() => setEditorFont(choice)}
                  style={[
                    styles.fontMenuOption,
                    isActive && styles.fontMenuOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.fontMenuOptionText,
                      isActive && styles.fontMenuOptionTextActive,
                    ]}
                  >
                    {choice}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {viewMode === 'text' ? (
        <NativeScratchEditor
          key={`text-editor-${selectedNote?.id ?? 'empty'}-${editorResetKey}`}
          text={noteContent}
          onChangeText={onChangeText}
          placeholder="Start typing..."
          fontSize={theme.typography.editorFontSize}
          fontFamily={EDITOR_FONT_FAMILIES[editorFont]}
          lineHeight={theme.typography.editorLineHeight}
          textInsetHorizontal={theme.spacing.editorX}
          textInsetVertical={theme.spacing.editorY}
          contentMaxWidth={theme.layout.editorReadableWidth}
          darkMode={isDarkMode}
          textColor={theme.colors.textPrimary}
          insertionPointColor={theme.colors.accent}
          selectionBackgroundColor={theme.colors.selectionBackground}
          placeholderColor={theme.colors.textTertiary}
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
          textColor={theme.colors.textPrimary}
          linkColor={theme.colors.link}
          codeBackgroundColor={theme.colors.codeBackground}
          codeBorderColor={theme.colors.codeBorder}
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
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.editorX,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.editorBackground,
  },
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
    paddingHorizontal: theme.spacing.sm,
    height: 20,
    justifyContent: 'center',
    borderRadius: theme.radius.xs,
  },
  fontMenuOptionActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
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

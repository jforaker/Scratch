import React, { useCallback, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import type { NativeSyntheticEvent } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  EDITOR_FONT_FAMILIES,
  getEditorLineHeight,
  type EditorFontChoice,
  type EditorFontSize,
} from '../../../constants/appearance';
import { isDarkTheme, type ThemeMode } from '../../../constants/theme';
import NativeScratchEditor, {
  type NativeScratchEditorHandle,
} from '../../../components/NativeScratchEditor';
import NativeScratchPreview from '../../../components/NativeScratchPreview';
import { useEvent } from '../../../services/appEvents';
import type { Note } from '../../../types/Note';
import { formatMetadata, formatStatus } from '../noteUtils';
import type { SaveStatusLabel } from '../saveStatus';
import type { ViewMode } from '../types';
import { EditorFontSegmentedControl } from './EditorFontSegmentedControl';
import { SaveStatusIndicator } from './SaveStatusIndicator';
import { ScratchMargin } from './ScratchMargin';
import { SpellCheckToggle } from './SpellCheckToggle';
import {
  marginPageCheckDelayMs,
  useDebouncedValue,
  useScratchMargin,
} from '../hooks/useScratchMargin';

const JAKE_TESTING = true;

export function ScratchEditorPane({
  selectedNote,
  viewMode,
  themeMode,
  editorFont,
  editorFontSize,
  editorResetKey,
  onChangeText,
  onChangeEditorFont,
  spellChecking,
  onSpellCheckingChange,
  saveStatusLabel,
}: {
  selectedNote: Note | null;
  viewMode: ViewMode;
  themeMode: ThemeMode;
  editorFont: EditorFontChoice;
  editorFontSize: EditorFontSize;
  editorResetKey: number;
  onChangeText: (value: string) => void;
  onChangeEditorFont: (value: EditorFontChoice) => void;
  spellChecking: boolean;
  onSpellCheckingChange: (enabled: boolean) => void;
  saveStatusLabel: SaveStatusLabel;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const noteContent = selectedNote?.content ?? '';
  const [draftText, setDraftText] = useState(noteContent);
  const [draftUpdatedAt, setDraftUpdatedAt] = useState(
    selectedNote?.updatedAt ?? Date.now(),
  );
  const isDarkMode = isDarkTheme(themeMode);
  const editorLineHeight = getEditorLineHeight(editorFontSize);
  const editorRef = useRef<NativeScratchEditorHandle>(null);
  const margin = useScratchMargin(selectedNote?.id ?? null);
  // An empty margin starts no timer. Once a slip exists, a keystroke only
  // resets one, and the page check runs on the text after the pause.
  const marginPageText = useDebouncedValue(
    draftText,
    marginPageCheckDelayMs,
    margin.slips.length > 0,
  );

  useEvent('focusNote', () => {
    editorRef.current?.focus();
  });

  const handleLift = useCallback(
    (event: NativeSyntheticEvent<{ text: string }>) => {
      margin.lift(event.nativeEvent.text ?? '');
    },
    [margin.lift],
  );

  const showSlip = useCallback((text: string) => {
    editorRef.current?.revealSlip(text);
  }, []);

  const handleChangeText = useCallback(
    (value: string) => {
      setDraftText(value);
      setDraftUpdatedAt(Date.now());
      onChangeText(value);
    },
    [onChangeText],
  );
  const liveNote = selectedNote
    ? {
        ...selectedNote,
        content: draftText,
        updatedAt: draftUpdatedAt,
      }
    : null;
  const metadataLabel = liveNote
    ? formatMetadata(liveNote)
    : 'No scratch selected';
  const statusLabel = formatStatus(draftText);

  return (
    <View style={styles.mainPane}>
      <View style={styles.editorHeader}>
        <Text numberOfLines={1} style={styles.metadataText}>
          {metadataLabel}
        </Text>
        <View style={styles.editorHeaderActions}>
          {selectedNote && viewMode === 'text' && margin.ready ? (
            <TouchableOpacity
              onPress={() => editorRef.current?.liftToMargin()}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Lift to margin"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.liftLabel}>Lift ⌘⇧L</Text>
            </TouchableOpacity>
          ) : null}
          {viewMode === 'text' && (
            <SpellCheckToggle
              enabled={spellChecking}
              onChange={onSpellCheckingChange}
            />
          )}
          {JAKE_TESTING && (
            <EditorFontSegmentedControl
              value={editorFont}
              onChange={onChangeEditorFont}
            />
          )}
        </View>
      </View>

      <View style={styles.editorRow}>
        {viewMode === 'text' ? (
          <NativeScratchEditor
            key={`text-editor-${selectedNote?.id ?? 'empty'}-${editorResetKey}`}
            ref={editorRef}
            text={draftText}
            onChangeText={handleChangeText}
            onLift={handleLift}
            placeholder="Start typing..."
            fontSize={editorFontSize}
            fontFamily={EDITOR_FONT_FAMILIES[editorFont]}
            lineHeight={editorLineHeight}
            textInsetHorizontal={theme.spacing.editorX}
            textInsetVertical={theme.spacing.editorY}
            contentMaxWidth={theme.layout.editorReadableWidth}
            darkMode={isDarkMode}
            textColor={theme.colors.textPrimary}
            insertionPointColor={theme.colors.accent}
            selectionBackgroundColor={theme.colors.selectionBackground}
            placeholderColor={theme.colors.textTertiary}
            spellChecking={spellChecking}
            onSpellCheckingChange={onSpellCheckingChange}
            style={styles.editor}
          />
        ) : (
          <NativeScratchPreview
            key="preview"
            text={draftText}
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
            style={[styles.editor, { paddingTop: theme.spacing.lg + 6 }]}
          />
        )}
        <ScratchMargin
          slips={margin.slips}
          pageText={marginPageText}
          onShowSlip={viewMode === 'text' ? showSlip : undefined}
          onRemoveSlip={margin.remove}
        />
      </View>

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>{statusLabel}</Text>
        <SaveStatusIndicator label={saveStatusLabel} darkMode={isDarkMode} />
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
  metadataText: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.textTertiary,
    fontSize: theme.typography.metadataFontSize,
    fontWeight: '500',
  },
  editorHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: theme.spacing.sm,
  },
  liftLabel: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    fontWeight: '500',
  },
  editorRow: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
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

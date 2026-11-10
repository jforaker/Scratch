import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { Note } from '../../../types/Note';
import { Hoverable } from './Hoverable';
import {
  buildQuickOpenResults,
  quickOpenKeyAction,
  type QuickOpenResult,
} from '../quickOpen';
import { AppIcon } from './AppControls';

const resultRowStride = 56;

export function QuickOpenPalette({
  notes,
  onOpenNote,
  onCreateScratch,
  onClose,
}: {
  notes: Note[];
  onOpenNote: (noteId: string) => void;
  onCreateScratch: (content: string) => void;
  onClose: () => void;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<TextInput>(null);
  const listRef = useRef<ScrollView>(null);
  const resultsRef = useRef<QuickOpenResult[]>([]);
  const selectedIndexRef = useRef(0);
  const didActivateRef = useRef(false);
  const results = useMemo(
    () => buildQuickOpenResults(notes, query),
    [notes, query],
  );
  const activeIndex =
    results.length === 0 ? 0 : Math.min(selectedIndex, results.length - 1);

  resultsRef.current = results;
  selectedIndexRef.current = activeIndex;

  // On macOS the overlay can mount while focus is still on the editor. Give
  // the search field focus explicitly so its keyDownEvents receive navigation,
  // Return, and Escape consistently.
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    listRef.current?.scrollTo({
      y: Math.max(0, activeIndex * resultRowStride - resultRowStride),
      animated: false,
    });
  }, [activeIndex]);

  const activate = (index: number) => {
    if (didActivateRef.current) return;

    const item = resultsRef.current[index];

    if (!item) return;

    didActivateRef.current = true;
    onClose();

    if (item.kind === 'scratch') {
      onOpenNote(item.id);
      return;
    }

    onCreateScratch(item.content);
  };

  const handlePaletteKey = (key: string | undefined) => {
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      setSelectedIndex((current) => {
        const action = quickOpenKeyAction(
          key,
          current,
          resultsRef.current.length,
        );

        return action.type === 'move' ? action.index : current;
      });
      return;
    }

    const action = quickOpenKeyAction(
      key,
      selectedIndexRef.current,
      resultsRef.current.length,
    );

    if (action.type === 'close') {
      onClose();
      return;
    }

    if (action.type === 'open') {
      activate(selectedIndexRef.current);
    }
  };

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close Quick Open"
        // macOS Pressables inside an absolute overlay do not always emit the
        // completed press event. Dismissing on press-in matches the result-row
        // workaround and makes clicks on the scrim reliable.
        onPress={Platform.OS === 'macos' ? undefined : onClose}
        onPressIn={Platform.OS === 'macos' ? onClose : undefined}
        onAccessibilityTap={Platform.OS === 'macos' ? onClose : undefined}
        style={styles.backdrop}
      />
      <View accessibilityLabel="Quick Open" style={styles.panel}>
        <View style={styles.searchHeader}>
          <View style={styles.field}>
            <Ionicons
              name="search-outline"
              size={15}
              color={theme.colors.textTertiary}
            />
            <TextInput
              ref={inputRef}
              autoFocus
              value={query}
              onChangeText={setQuery}
              placeholder="Jump to a scratch"
              placeholderTextColor={theme.colors.textTertiary}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              style={styles.input}
              onSubmitEditing={() => activate(selectedIndexRef.current)}
              // Escape is delivered by the macOS TextInput bridge as a key
              // press (rather than key-down), so handle it on that event too.
              onKeyPress={(event) => {
                if (event.nativeEvent.key === 'Escape') onClose();
              }}
              {...({
                keyDownEvents: [
                  { key: 'ArrowUp' },
                  { key: 'ArrowDown' },
                  { key: 'Escape' },
                  { key: 'Enter' },
                ],
                onKeyDown: (event: { nativeEvent: { key?: string } }) => {
                  handlePaletteKey(event.nativeEvent.key);
                },
              } as object)}
            />
            <Text style={styles.shortcut}>⌘K</Text>
          </View>
        </View>

        <ScrollView
          ref={listRef}
          keyboardShouldPersistTaps="always"
          style={styles.list}
          contentContainerStyle={styles.listContent}
        >
          {results.map((result, index) => (
            <React.Fragment key={`${result.kind}-${result.id}`}>
              {result.kind === 'command' && index > 0 ? (
                <View style={styles.commandRule} />
              ) : null}
              <ResultRow
                result={result}
                isSelected={index === activeIndex}
                onPress={() => activate(index)}
              />
            </React.Fragment>
          ))}
        </ScrollView>

        <Text style={styles.hint}>
          Arrows to move · Return to open · Esc to close
        </Text>
      </View>
    </View>
  );
}

function ResultRow({
  result,
  isSelected,
  onPress,
}: {
  result: QuickOpenResult;
  isSelected: boolean;
  onPress: () => void;
}) {
  const { styles } = useStyles(stylesheet);
  const label =
    result.kind === 'scratch'
      ? `${result.title}, ${result.location}`
      : result.title;

  return (
    <Hoverable
      // Pressable's onPress can miss pointer clicks inside a macOS
      // ScrollView. The sidebar uses onPressIn for the same native behavior;
      // keep onPress for the other React Native platforms.
      onPress={Platform.OS === 'macos' ? undefined : onPress}
      onPressIn={Platform.OS === 'macos' ? onPress : undefined}
      onAccessibilityTap={Platform.OS === 'macos' ? onPress : undefined}
      activeOpacity={0.74}
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
      style={[styles.row, isSelected && styles.rowSelected]}
      hoveredStyle={!isSelected && styles.rowHovered}
    >
      {result.kind === 'command' ? (
        <View style={styles.commandIcon}>
          <AppIcon name="new-scratch" />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <Text
          numberOfLines={1}
          style={[styles.rowTitle, isSelected && styles.rowTitleSelected]}
        >
          {result.title}
        </Text>
        {result.kind === 'scratch' && result.snippet.length > 0 ? (
          <Text numberOfLines={1} style={styles.rowSnippet}>
            {result.snippet}
          </Text>
        ) : null}
        {result.kind === 'command' ? (
          <Text numberOfLines={1} style={styles.rowSnippet}>
            {result.detail}
          </Text>
        ) : null}
      </View>
      {result.kind === 'scratch' ? (
        <View style={styles.rowMeta}>
          <Text numberOfLines={1} style={styles.rowLocation}>
            {result.location}
          </Text>
          <Text numberOfLines={1} style={styles.rowDate}>
            {result.dateLabel}
          </Text>
        </View>
      ) : null}
    </Hoverable>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 80,
    alignItems: 'center',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: theme.colors.shadow,
    opacity: 0.28,
  },
  panel: {
    width: 560,
    maxWidth: '92%',
    marginTop: 76,
    borderRadius: theme.radius.xl,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackgroundActive,
    overflow: 'hidden',
    shadowColor: theme.colors.shadow,
    shadowOffset: {
      width: 0,
      height: 18,
    },
    shadowOpacity: 0.22,
    shadowRadius: 40,
  },
  searchHeader: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: theme.layout.hairlineWidth,
    borderBottomColor: theme.colors.separator,
  },
  field: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.searchBackground,
  },
  input: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: 15,
    padding: 0,
  },
  shortcut: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    backgroundColor: theme.colors.badgeBackground,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  list: {
    maxHeight: 360,
  },
  listContent: {
    paddingVertical: theme.spacing.sm,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginHorizontal: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.lg,
  },
  commandRule: {
    height: theme.layout.hairlineWidth,
    marginHorizontal: theme.spacing.lg,
    marginVertical: theme.spacing.xs,
    backgroundColor: theme.colors.separator,
  },
  rowSelected: {
    backgroundColor: theme.colors.selectionBackground,
    borderRadius: theme.radius.lg,
  },
  rowHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  commandIcon: {
    width: 22,
    alignItems: 'center',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
  },
  rowTitleSelected: {
    color: theme.colors.accent,
    fontWeight: '700',
  },
  rowSnippet: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    lineHeight: 16,
    marginTop: 2,
  },
  rowMeta: {
    width: 108,
    alignItems: 'flex-end',
  },
  rowLocation: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.captionFontSize,
    lineHeight: 16,
    fontWeight: '500',
  },
  rowDate: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    lineHeight: 16,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  hint: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    lineHeight: 16,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
  },
}));

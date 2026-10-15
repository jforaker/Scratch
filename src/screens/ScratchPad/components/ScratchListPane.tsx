import React, { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { Hoverable } from './Hoverable';
import type { Note } from '../../../types/Note';
import { revealNotesInFinder } from '../../../services/noteFiles';
import {
  formatSidebarDateLabel,
  getNoteSnippet,
  getSidebarTitle,
} from '../noteUtils';
import type { ListPaneCopy } from '../routes';
import { MainPaneDocument } from './MainPaneDocument';
import { NoteMenu, type NoteMenuItem } from './NoteMenu';

export function ScratchListPane({
  copy,
  notes,
  selectedNoteId,
  showShelfAction,
  isTrashView,
  onOpenNote,
  onRemoveFromShelf,
  onDeleteNote,
  onRestoreNote,
  onDeleteNoteForever,
  onReturnToScratch,
}: {
  copy: ListPaneCopy;
  notes: Note[];
  selectedNoteId: string | null;
  showShelfAction: boolean;
  isTrashView: boolean;
  onOpenNote: (noteId: string) => void;
  onRemoveFromShelf: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onRestoreNote: (noteId: string) => void;
  onDeleteNoteForever: (noteId: string) => void;
  onReturnToScratch: () => void;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const [filterText, setFilterText] = useState('');
  const [openMenuNoteId, setOpenMenuNoteId] = useState<string | null>(null);

  const visibleNotes = useMemo(() => {
    const query = filterText.trim().toLowerCase();

    if (!query) return notes;

    return notes.filter(
      (note) =>
        getSidebarTitle(note).toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query),
    );
  }, [filterText, notes]);

  return (
    <MainPaneDocument copy={copy} onReturnToScratch={onReturnToScratch}>
      {notes.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{copy.emptyTitle}</Text>
          <Text style={styles.emptyDetail}>{copy.emptyDetail}</Text>
        </View>
      ) : (
        <>
          <View style={styles.filterField}>
            <Ionicons
              name="search-outline"
              size={15}
              color={theme.colors.textTertiary}
            />
            <TextInput
              value={filterText}
              onChangeText={setFilterText}
              placeholder={`Filter ${copy.title.toLowerCase()}`}
              placeholderTextColor={theme.colors.textTertiary}
              style={styles.filterInput}
            />
          </View>

          <View style={styles.list}>
            {visibleNotes.map((note) => (
              <ListRow
                key={note.id}
                note={note}
                isSelected={note.id === selectedNoteId}
                isMenuOpen={openMenuNoteId === note.id}
                showShelfAction={showShelfAction}
                isTrashView={isTrashView}
                onToggleMenu={() =>
                  setOpenMenuNoteId((current) =>
                    current === note.id ? null : note.id,
                  )
                }
                onCloseMenu={() => setOpenMenuNoteId(null)}
                onOpenNote={onOpenNote}
                onRemoveFromShelf={onRemoveFromShelf}
                onDeleteNote={onDeleteNote}
                onRestoreNote={onRestoreNote}
                onDeleteNoteForever={onDeleteNoteForever}
              />
            ))}
            {visibleNotes.length === 0 && (
              <Text style={styles.emptyDetail}>No matches</Text>
            )}
          </View>
        </>
      )}
    </MainPaneDocument>
  );
}

function ListRow({
  note,
  isSelected,
  isMenuOpen,
  showShelfAction,
  isTrashView,
  onToggleMenu,
  onCloseMenu,
  onOpenNote,
  onRemoveFromShelf,
  onDeleteNote,
  onRestoreNote,
  onDeleteNoteForever,
}: {
  note: Note;
  isSelected: boolean;
  isMenuOpen: boolean;
  showShelfAction: boolean;
  isTrashView: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onOpenNote: (noteId: string) => void;
  onRemoveFromShelf: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onRestoreNote: (noteId: string) => void;
  onDeleteNoteForever: (noteId: string) => void;
}) {
  const { styles } = useStyles(stylesheet);
  const title = getSidebarTitle(note);
  const snippet = getNoteSnippet(note);

  const menuItems: NoteMenuItem[] = isTrashView
    ? [
        {
          label: 'Put Back',
          icon: 'restore',
          onPress: () => {
            onCloseMenu();
            onRestoreNote(note.id);
          },
        },
        {
          label: 'Delete Permanently',
          icon: 'delete',
          destructive: true,
          onPress: () => {
            onCloseMenu();
            onDeleteNoteForever(note.id);
          },
        },
      ]
    : [
        {
          label: 'Open Scratch',
          icon: 'open',
          onPress: () => {
            onCloseMenu();
            onOpenNote(note.id);
          },
        },
        ...(showShelfAction
          ? [
              {
                label: 'Remove from Shelf',
                icon: 'unshelf' as const,
                onPress: () => {
                  onCloseMenu();
                  onRemoveFromShelf(note.id);
                },
              },
            ]
          : []),
        {
          label: 'Reveal in Finder',
          icon: 'finder',
          onPress: () => {
            onCloseMenu();
            revealNotesInFinder();
          },
        },
        {
          label: 'Move to Trash',
          icon: 'delete',
          destructive: true,
          onPress: () => {
            onCloseMenu();
            onDeleteNote(note.id);
          },
        },
      ];

  return (
    <View
      style={[styles.rowContainer, isMenuOpen && styles.rowContainerMenuOpen]}
    >
      <Hoverable
        onPress={() => {
          // A trashed scratch is not editable until it is restored.
          if (!isTrashView) onOpenNote(note.id);
        }}
        activeOpacity={isTrashView ? 1 : 0.74}
        accessibilityLabel={title}
        accessibilityState={{ selected: isSelected }}
        style={[styles.row, isSelected && styles.rowSelected]}
        hoveredStyle={!isSelected && !isTrashView && styles.rowHovered}
      >
        <Text style={styles.rowDate}>{formatSidebarDateLabel(note)}</Text>
        <View style={styles.rowText}>
          <Text numberOfLines={1} style={styles.rowTitle}>
            {title}
          </Text>
          {snippet.length > 0 && (
            <Text numberOfLines={1} style={styles.rowSnippet}>
              {snippet}
            </Text>
          )}
        </View>
        {isTrashView ? (
          <Hoverable
            onPress={() => onRestoreNote(note.id)}
            activeOpacity={0.74}
            accessibilityLabel={`Put back ${title}`}
            style={styles.putBackButton}
            hoveredStyle={styles.putBackButtonHovered}
          >
            <Text style={styles.putBackLabel}>Put Back</Text>
          </Hoverable>
        ) : (
          <Hoverable
            onPress={onToggleMenu}
            activeOpacity={0.74}
            accessibilityLabel={`Actions for ${title}`}
            style={styles.rowMenuButton}
            hoveredStyle={styles.rowMenuButtonHovered}
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={17}
              color={styles.rowDate.color}
            />
          </Hoverable>
        )}
      </Hoverable>

      {isMenuOpen && <NoteMenu items={menuItems} anchor="right" top={44} />}
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  filterField: {
    height: 30,
    maxWidth: 280,
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.searchBackground,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  filterInput: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.toolbarFontSize,
    padding: 0,
  },
  list: {
    marginTop: theme.spacing.lg,
  },
  rowContainer: {
    position: 'relative',
    zIndex: 1,
  },
  // React Native stacks siblings by source order when zIndex ties, so a
  // row's dropdown would render underneath every row below it. Lifting the
  // open row above its siblings keeps the menu on top regardless of position
  // in the list.
  rowContainerMenuOpen: {
    zIndex: 50,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderBottomWidth: theme.layout.hairlineWidth,
    borderBottomColor: theme.colors.separator,
  },
  rowSelected: {
    backgroundColor: theme.colors.selectionBackground,
  },
  rowHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  rowDate: {
    width: 68,
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    fontVariant: ['tabular-nums'],
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    lineHeight: 20,
  },
  rowSnippet: {
    color: theme.colors.textTertiary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 1,
  },
  rowMenuButton: {
    width: theme.layout.iconButtonSize,
    height: theme.layout.iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  rowMenuButtonHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  putBackButton: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 4,
    borderRadius: theme.radius.md,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackground,
  },
  putBackButtonHovered: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  putBackLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.captionFontSize,
    fontWeight: '500',
  },
  emptyState: {
    marginTop: 32,
  },
  emptyTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  emptyDetail: {
    color: theme.colors.textTertiary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 2,
  },
}));

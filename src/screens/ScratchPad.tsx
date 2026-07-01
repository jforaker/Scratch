import React, { useEffect, useMemo, useState } from 'react';
import { Alert, useColorScheme, View } from 'react-native';
import {
  createStyleSheet,
  UnistylesRuntime,
  useStyles,
} from 'react-native-unistyles';
import type { ThemeMode } from '../constants/theme';
import type { Note } from '../types/Note';
import {
  clearNoteContent,
  createNote,
  deleteNote,
  loadAllNotes,
  loadThemeMode,
  migrateIfNeeded,
  saveNoteContent,
  saveThemeMode,
} from '../services/storage';
import { ScratchEditorPane } from './ScratchPad/components/ScratchEditorPane';
import { ScratchSidebar } from './ScratchPad/components/ScratchSidebar';
import { ScratchToolbar } from './ScratchPad/components/ScratchToolbar';
import {
  buildSidebarGroups,
  formatMetadata,
  formatStatus,
  getSidebarTitle,
  sortNotesByTimestamp,
} from './ScratchPad/noteUtils';
import type { ViewMode } from './ScratchPad/types';

export default function ScratchPad() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const [searchText, setSearchText] = useState('');
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [isNoteMenuOpen, setIsNoteMenuOpen] = useState(false);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const systemColorScheme = useColorScheme();
  const activeNoteId = selectedNoteId ?? notes[0]?.id ?? null;
  const { styles } = useStyles(stylesheet);

  useEffect(() => {
    const loadNotes = async () => {
      await migrateIfNeeded();
      const loaded = await loadAllNotes();
      if (loaded.length > 0) {
        const sorted = sortNotesByTimestamp(loaded);
        setNotes(sorted);
        setSelectedNoteId(sorted[0].id);
        return;
      }

      const firstNote = await createNote();
      setNotes([firstNote]);
      setSelectedNoteId(firstNote.id);
    };
    loadNotes();
  }, []);

  useEffect(() => {
    const loadTheme = async () => {
      const savedTheme = await loadThemeMode();
      const resolvedTheme: ThemeMode =
        savedTheme ?? (systemColorScheme === 'dark' ? 'dark' : 'light');
      setThemeMode(resolvedTheme);
      UnistylesRuntime.setTheme(resolvedTheme);
    };
    loadTheme();
  }, [systemColorScheme]);

  const selectedNote = useMemo(
    () => notes.find((note) => note.id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  const filteredNotes = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const sorted = sortNotesByTimestamp(notes);

    if (!query) return sorted;

    return sorted.filter((note) => {
      const title = getSidebarTitle(note).toLowerCase();
      return (
        title.includes(query) || note.content.toLowerCase().includes(query)
      );
    });
  }, [notes, searchText]);

  const sidebarGroups = useMemo(
    () => buildSidebarGroups(filteredNotes),
    [filteredNotes],
  );

  const metadataLabel = selectedNote
    ? formatMetadata(selectedNote)
    : 'No scratch selected';
  const statusLabel = selectedNote
    ? formatStatus(selectedNote.content)
    : 'Ln 1, Col 1 • Plain Text • LF • UTF-8';
  const toolbarTitle = selectedNote ? getSidebarTitle(selectedNote) : 'Scratch';

  const handleChangeText = (value: string) => {
    if (!activeNoteId) return;

    const updatedAt = Date.now();
    setNotes((prev) =>
      sortNotesByTimestamp(
        prev.map((note) =>
          note.id === activeNoteId
            ? { ...note, content: value, updatedAt }
            : note,
        ),
      ),
    );
    saveNoteContent(activeNoteId, value);
  };

  const handleClear = () => {
    if (!activeNoteId) return;

    setIsNoteMenuOpen(false);
    setIsSettingsMenuOpen(false);
    Alert.alert(
      'Clear this scratch?',
      'Everything in this note will be erased.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setNotes((prev) =>
              prev.map((note) =>
                note.id === activeNoteId
                  ? { ...note, content: '', updatedAt: Date.now() }
                  : note,
              ),
            );
            setEditorResetKey((current) => current + 1);
            clearNoteContent(activeNoteId);
          },
        },
      ],
    );
  };

  const handleDelete = () => {
    if (!activeNoteId) return;

    setIsNoteMenuOpen(false);
    setIsSettingsMenuOpen(false);
    Alert.alert(
      'Delete this scratch?',
      'This note will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const noteIdToDelete = activeNoteId;

            if (notes.length <= 1) {
              await deleteNote(noteIdToDelete);
              const replacement = await createNote();
              setNotes([replacement]);
              setSelectedNoteId(replacement.id);
              return;
            }

            const currentIndex = notes.findIndex(
              (note) => note.id === noteIdToDelete,
            );
            const remaining = notes.filter(
              (note) => note.id !== noteIdToDelete,
            );
            const sortedRemaining = sortNotesByTimestamp(remaining);
            const fallbackIndex = Math.min(
              currentIndex,
              sortedRemaining.length - 1,
            );
            const nextSelection = sortedRemaining[Math.max(0, fallbackIndex)];

            setNotes(sortedRemaining);
            setSelectedNoteId(nextSelection?.id ?? null);
            await deleteNote(noteIdToDelete);
          },
        },
      ],
    );
  };

  const handleAddNote = async () => {
    const note = await createNote();
    setNotes((prev) => sortNotesByTimestamp([...prev, note]));
    setSelectedNoteId(note.id);
    setViewMode('text');
    setIsNoteMenuOpen(false);
    setIsSettingsMenuOpen(false);
  };

  const handleSelectNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setIsNoteMenuOpen(false);
    setIsSettingsMenuOpen(false);
  };

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(nextTheme);
    UnistylesRuntime.setTheme(nextTheme);
    saveThemeMode(nextTheme);
    setIsSettingsMenuOpen(false);
  };

  return (
    <View style={styles.container}>
      <ScratchToolbar
        isSidebarCollapsed={isSidebarCollapsed}
        toolbarTitle={toolbarTitle}
        viewMode={viewMode}
        searchText={searchText}
        isNoteMenuOpen={isNoteMenuOpen}
        isSettingsMenuOpen={isSettingsMenuOpen}
        themeMode={themeMode}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        onChangeViewMode={setViewMode}
        onChangeSearchText={setSearchText}
        onToggleNoteMenu={() => {
          setIsNoteMenuOpen((prev) => !prev);
          setIsSettingsMenuOpen(false);
        }}
        onToggleSettingsMenu={() => {
          setIsSettingsMenuOpen((prev) => !prev);
          setIsNoteMenuOpen(false);
        }}
        onClear={handleClear}
        onDelete={handleDelete}
        onToggleTheme={handleToggleTheme}
      />

      <View style={styles.body}>
        <ScratchSidebar
          isCollapsed={isSidebarCollapsed}
          groups={sidebarGroups}
          selectedNoteId={selectedNote?.id ?? null}
          filteredNoteCount={filteredNotes.length}
          onAddNote={handleAddNote}
          onSelectNote={handleSelectNote}
        />

        <ScratchEditorPane
          selectedNote={selectedNote}
          viewMode={viewMode}
          themeMode={themeMode}
          metadataLabel={metadataLabel}
          statusLabel={statusLabel}
          editorResetKey={editorResetKey}
          onChangeText={handleChangeText}
        />
      </View>
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.windowBackground,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    zIndex: 0,
  },
}));

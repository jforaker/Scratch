import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import type { Note } from '../../../types/Note';
import {
  clearNoteContent,
  createNote,
  deleteNote,
  loadAllNotes,
  saveNoteContent,
} from '../../../services/storage';
import {
  buildSidebarGroups,
  formatMetadata,
  formatStatus,
  getCompactSidebarTitle,
  getSidebarTitle,
  sortNotesByTimestamp,
} from '../noteUtils';

interface UseScratchNotesOptions {
  searchText: string;
  onCloseMenus: () => void;
  onShowTextView: () => void;
}

export function useScratchNotes({
  searchText,
  onCloseMenus,
  onShowTextView,
}: UseScratchNotesOptions) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const activeNoteId = selectedNoteId ?? notes[0]?.id ?? null;

  useEffect(() => {
    const loadNotes = async () => {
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
  const selectedNoteIndex = filteredNotes.findIndex(
    (note) => note.id === activeNoteId,
  );
  const canNavigatePrevious = selectedNoteIndex > 0;
  const canNavigateNext =
    selectedNoteIndex >= 0 && selectedNoteIndex < filteredNotes.length - 1;

  const metadataLabel = selectedNote
    ? formatMetadata(selectedNote)
    : 'No scratch selected';
  const statusLabel = selectedNote
    ? formatStatus(selectedNote.content)
    : 'Ln 1, Col 1 • Plain Text • LF • UTF-8';
  const toolbarTitle = selectedNote
    ? getCompactSidebarTitle(selectedNote)
    : 'Scratch';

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

    onCloseMenus();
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

    onCloseMenus();
    const deleteButton = {
      text: 'Delete',
      style: 'destructive' as const,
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
        const remaining = notes.filter((note) => note.id !== noteIdToDelete);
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
    };
    const cancelButton = { text: 'Cancel', style: 'cancel' as const };
    const deleteButtons =
      Platform.OS === 'macos'
        ? [deleteButton, cancelButton]
        : [cancelButton, deleteButton];

    Alert.alert(
      'Delete this scratch?',
      'This note will be permanently deleted.',
      deleteButtons,
    );
  };

  const handleAddNote = async () => {
    const note = await createNote();
    setNotes((prev) => sortNotesByTimestamp([...prev, note]));
    setSelectedNoteId(note.id);
    onShowTextView();
    onCloseMenus();
  };

  const handleSelectNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    onCloseMenus();
  };

  const handleNavigatePrevious = () => {
    if (!canNavigatePrevious) return;

    handleSelectNote(filteredNotes[selectedNoteIndex - 1].id);
  };

  const handleNavigateNext = () => {
    if (!canNavigateNext) return;

    handleSelectNote(filteredNotes[selectedNoteIndex + 1].id);
  };

  return {
    canNavigatePrevious,
    canNavigateNext,
    editorResetKey,
    filteredNoteCount: filteredNotes.length,
    metadataLabel,
    selectedNote,
    sidebarGroups,
    statusLabel,
    toolbarTitle,
    handleAddNote,
    handleChangeText,
    handleClear,
    handleDelete,
    handleNavigateNext,
    handleNavigatePrevious,
    handleSelectNote,
  };
}

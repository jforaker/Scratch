import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import type { Note } from '../../../types/Note';
import type { SidebarGroupKey } from '../types';
import {
  createNote,
  deleteNote,
  loadAllNotes,
  saveNoteContent,
  setNoteShelved,
  setNoteTrashed,
} from '../../../services/storage';
import {
  NoteSaveQueue,
  type NoteSaveActivity,
} from '../../../services/noteSaveQueue';
import { useSaveStatus } from './useSaveStatus';
import {
  buildSidebarGroups,
  buildSidebarGroupsWithTrash,
  getCompactSidebarTitle,
  isShelved,
  isTrashed,
  sortNotesByShelvedAt,
  sortNotesByTimestamp,
  sortNotesByTrashedAt,
} from '../noteUtils';

interface UseScratchNotesOptions {
  onCloseMenus: () => void;
  onShowTextView: () => void;
}

export function useScratchNotes({
  onCloseMenus,
  onShowTextView,
}: UseScratchNotesOptions) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [editorResetKey, setEditorResetKey] = useState(0);
  // Trashed scratches stay in `notes` so the Trash view can list them, but
  // they are excluded from everywhere a scratch can be read or edited.
  const activeNotes = useMemo(
    () => notes.filter((note) => !isTrashed(note)),
    [notes],
  );
  const isSelectionAvailable = activeNotes.some(
    (note) => note.id === selectedNoteId,
  );
  const activeNoteId =
    (isSelectionAvailable ? selectedNoteId : null) ??
    activeNotes[0]?.id ??
    null;
  const activeNoteIdRef = useRef<string | null>(null);
  const draftContentRef = useRef(new Map<string, string>());
  const filteredNotesRef = useRef<Note[]>([]);
  const mountedRef = useRef(true);
  const notesRef = useRef<Note[]>([]);
  const saveQueueRef = useRef<NoteSaveQueue | null>(null);
  const saveActivityRef = useRef<(event: NoteSaveActivity) => void>(() => {});

  if (!saveQueueRef.current) {
    saveQueueRef.current = new NoteSaveQueue({
      persist: ({ noteId, content, updatedAt }) =>
        saveNoteContent(noteId, content, updatedAt),
      onCommit: ({ noteId, content, updatedAt }) => {
        if (!mountedRef.current) return;

        setNotes((current) =>
          sortNotesByTimestamp(
            current.map((note) =>
              note.id === noteId ? { ...note, content, updatedAt } : note,
            ),
          ),
        );
      },
      onError: (error, { noteId }) => {
        console.error(`Could not save scratch ${noteId}`, error);
      },
      onActivity: (event) => {
        saveActivityRef.current(event);
      },
    });
  }

  const saveQueue = saveQueueRef.current;
  activeNoteIdRef.current = activeNoteId;
  notesRef.current = notes;

  useEffect(() => {
    let cancelled = false;

    const loadNotes = async () => {
      const loaded = await loadAllNotes();
      if (cancelled) return;

      const sorted = sortNotesByTimestamp(loaded);
      const firstEditable = sorted.find((note) => !isTrashed(note));

      if (firstEditable) {
        setNotes(sorted);
        setSelectedNoteId(firstEditable.id);
        return;
      }

      // Everything on disk is in the Trash: start a fresh scratch, but keep
      // the trashed ones around so they stay restorable.
      const firstNote = await createNote();
      if (cancelled) return;

      setNotes([...sorted, firstNote]);
      setSelectedNoteId(firstNote.id);
    };
    loadNotes();

    return () => {
      cancelled = true;
    };
  }, []);

  const storedSelectedNote =
    notes.find((note) => note.id === activeNoteId) ?? null;
  const saveStatus = useSaveStatus(
    activeNoteId,
    storedSelectedNote?.updatedAt ?? null,
  );
  saveActivityRef.current = saveStatus.onActivity;
  const selectedNote = storedSelectedNote
    ? {
        ...storedSelectedNote,
        content:
          draftContentRef.current.get(storedSelectedNote.id) ??
          storedSelectedNote.content,
      }
    : null;

  // The sidebar always shows the full timeline. Finding a scratch now belongs
  // to Quick Open, so its keyboard navigation uses this complete ordering too.
  const filteredNotes = useMemo(
    () => sortNotesByTimestamp(activeNotes),
    [activeNotes],
  );

  const sidebarGroups = useMemo(
    () => buildSidebarGroupsWithTrash(filteredNotes, notes),
    [filteredNotes, notes],
  );

  // Every list pane (Today, Yesterday, Past 7 Days, Shelf, Archive,
  // Forgotten, Trash) browses everything, not the sidebar search results —
  // each pane carries its own filter field.
  const destinationNotes = useMemo(() => {
    const groups = buildSidebarGroups(sortNotesByTimestamp(notes));
    const byKey = (key: SidebarGroupKey) =>
      groups.find((group) => group.key === key)?.notes ?? [];

    return {
      today: byKey('today'),
      yesterday: byKey('yesterday'),
      past7: byKey('past7'),
      shelf: sortNotesByShelvedAt(byKey('shelf')),
      archive: byKey('archive'),
      forgotten: byKey('forgotten'),
      trash: sortNotesByTrashedAt(byKey('trash')),
    };
  }, [notes]);
  filteredNotesRef.current = filteredNotes;
  const selectedNoteIndex = filteredNotes.findIndex(
    (note) => note.id === activeNoteId,
  );
  const canNavigatePrevious = selectedNoteIndex > 0;
  const canNavigateNext =
    selectedNoteIndex >= 0 && selectedNoteIndex < filteredNotes.length - 1;

  const toolbarTitle = selectedNote
    ? getCompactSidebarTitle(selectedNote)
    : 'Scratch';

  useEffect(() => {
    mountedRef.current = true;
    const appStateSubscription = AppState.addEventListener(
      'change',
      (state) => {
        if (state !== 'active') {
          saveQueue.flushAll();
        }
      },
    );

    return () => {
      mountedRef.current = false;
      appStateSubscription.remove();
      saveQueue.flushAll();
    };
  }, [saveQueue]);

  const handleChangeText = useCallback(
    (value: string) => {
      const noteId = activeNoteIdRef.current;
      if (!noteId) return;

      draftContentRef.current.set(noteId, value);
      saveQueue.schedule(noteId, value);
    },
    [saveQueue],
  );

  const handleClear = useCallback(() => {
    const noteId = activeNoteIdRef.current;
    if (!noteId) return;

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
            const updatedAt = Date.now();
            draftContentRef.current.set(noteId, '');
            saveQueue.schedule(noteId, '', updatedAt);
            saveQueue.flush(noteId);
            setEditorResetKey((current) => current + 1);
          },
        },
      ],
    );
  }, [onCloseMenus, saveQueue]);

  const handleSetShelved = useCallback(
    (noteId: string, shelved: boolean) => {
      const shelvedAt = shelved ? Date.now() : null;

      // Update in place so the sidebar count and preview move immediately;
      // the scratch stays open and its markdown file is untouched.
      setNotes((current) =>
        current.map((note) =>
          note.id === noteId ? { ...note, shelvedAt } : note,
        ),
      );
      onCloseMenus();

      setNoteShelved(noteId, shelvedAt).catch((error) => {
        console.error(
          `Could not update the Shelf for scratch ${noteId}`,
          error,
        );
      });
    },
    [onCloseMenus],
  );

  const handleToggleShelf = useCallback(() => {
    const noteId = activeNoteIdRef.current;
    if (!noteId) return;

    const note = notesRef.current.find((candidate) => candidate.id === noteId);
    if (!note) return;

    handleSetShelved(noteId, !isShelved(note));
  }, [handleSetShelved]);

  // Reversible, so it does not ask for confirmation. The markdown file stays
  // on disk and the scratch is restorable from the Trash view.
  const handleDeleteNote = useCallback(
    async (noteIdToTrash: string) => {
      onCloseMenus();
      await saveQueue.flush(noteIdToTrash);
      draftContentRef.current.delete(noteIdToTrash);

      const trashedAt = Date.now();
      const remaining = notesRef.current.filter(
        (note) => note.id !== noteIdToTrash && !isTrashed(note),
      );

      setNotes((current) =>
        current.map((note) =>
          note.id === noteIdToTrash
            ? { ...note, trashedAt, shelvedAt: null }
            : note,
        ),
      );

      // Never leave the editor with nothing to show.
      if (remaining.length === 0) {
        const replacement = await createNote();
        setNotes((current) => [...current, replacement]);
        setSelectedNoteId(replacement.id);
      } else if (activeNoteIdRef.current === noteIdToTrash) {
        setSelectedNoteId(sortNotesByTimestamp(remaining)[0].id);
      }

      try {
        await setNoteTrashed(noteIdToTrash, trashedAt);
      } catch (error) {
        console.error(
          `Could not move scratch ${noteIdToTrash} to Trash`,
          error,
        );
      }
    },
    [onCloseMenus, saveQueue],
  );

  const handleRestoreNote = useCallback((noteId: string) => {
    setNotes((current) =>
      current.map((note) =>
        note.id === noteId ? { ...note, trashedAt: null } : note,
      ),
    );

    setNoteTrashed(noteId, null).catch((error) => {
      console.error(`Could not restore scratch ${noteId}`, error);
    });
  }, []);

  const handleDeleteNoteForever = useCallback(
    (noteIdToDelete: string) => {
      const deleteButton = {
        text: 'Delete',
        style: 'destructive' as const,
        onPress: async () => {
          await saveQueue.cancel(noteIdToDelete);
          draftContentRef.current.delete(noteIdToDelete);
          setNotes((current) =>
            current.filter((note) => note.id !== noteIdToDelete),
          );

          try {
            await deleteNote(noteIdToDelete);
          } catch (error) {
            console.error(`Could not delete scratch ${noteIdToDelete}`, error);
          }
        },
      };
      const cancelButton = { text: 'Cancel', style: 'cancel' as const };

      Alert.alert(
        'Delete this scratch permanently?',
        "The file moves to the Finder's Trash and leaves Scratch.",
        Platform.OS === 'macos'
          ? [deleteButton, cancelButton]
          : [cancelButton, deleteButton],
      );
    },
    [saveQueue],
  );

  // Kept argument-free: this is wired straight to the native menu event and to
  // onPress handlers, both of which would otherwise pass an argument along.
  const handleDelete = useCallback(() => {
    const noteId = activeNoteIdRef.current;
    if (!noteId) return;

    handleDeleteNote(noteId);
  }, [handleDeleteNote]);

  const handleAddNote = useCallback(
    async (initialContent?: string) => {
      // Callers that are press handlers may pass an event. Only a string is
      // starting text; anything else begins a blank scratch.
      const content = typeof initialContent === 'string' ? initialContent : '';
      const outgoingNoteId = activeNoteIdRef.current;
      if (outgoingNoteId) {
        await saveQueue.flush(outgoingNoteId);
      }
      await saveQueue.flushAll();

      const note = await createNote(content);
      setNotes((prev) => sortNotesByTimestamp([...prev, note]));
      setSelectedNoteId(note.id);
      onShowTextView();
      onCloseMenus();
    },
    [onCloseMenus, onShowTextView, saveQueue],
  );

  const handleSelectNote = useCallback(
    (noteId: string) => {
      const outgoingNoteId = activeNoteIdRef.current;
      if (outgoingNoteId === noteId) {
        onCloseMenus();
        return;
      }

      if (outgoingNoteId) {
        saveQueue.flush(outgoingNoteId);
      }

      setSelectedNoteId(noteId);
      onCloseMenus();
    },
    [onCloseMenus, saveQueue],
  );

  const handleNavigatePrevious = useCallback(() => {
    const currentNoteId = activeNoteIdRef.current;
    const currentNotes = filteredNotesRef.current;
    const currentIndex = currentNotes.findIndex(
      (note) => note.id === currentNoteId,
    );
    if (currentIndex <= 0) return;

    handleSelectNote(currentNotes[currentIndex - 1].id);
  }, [handleSelectNote]);

  const handleNavigateNext = useCallback(() => {
    const currentNoteId = activeNoteIdRef.current;
    const currentNotes = filteredNotesRef.current;
    const currentIndex = currentNotes.findIndex(
      (note) => note.id === currentNoteId,
    );
    if (currentIndex < 0 || currentIndex >= currentNotes.length - 1) return;

    handleSelectNote(currentNotes[currentIndex + 1].id);
  }, [handleSelectNote]);

  return {
    notes,
    canNavigatePrevious,
    canNavigateNext,
    destinationNotes,
    editorResetKey,
    filteredNoteCount: filteredNotes.length,
    isSelectedNoteShelved: selectedNote ? isShelved(selectedNote) : false,
    selectedNote,
    sidebarGroups,
    saveStatusLabel: saveStatus.label,
    toolbarTitle,
    handleAddNote,
    handleChangeText,
    handleClear,
    handleDelete,
    handleDeleteNote,
    handleDeleteNoteForever,
    handleRestoreNote,
    handleNavigateNext,
    handleNavigatePrevious,
    handleSelectNote,
    handleSetShelved,
    handleToggleShelf,
  };
}

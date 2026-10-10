import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  NativeEventEmitter,
  NativeModules,
  Platform,
  View,
} from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { SettingsPane } from './ScratchPad/components/SettingsPane';
import { ScratchEditorPane } from './ScratchPad/components/ScratchEditorPane';
import { ScratchListPane } from './ScratchPad/components/ScratchListPane';
import { ScratchSidebar } from './ScratchPad/components/ScratchSidebar';
import { ScratchToolbar } from './ScratchPad/components/ScratchToolbar';
import { QuickOpenPalette } from './ScratchPad/components/QuickOpenPalette';
import { useScratchMenus } from './ScratchPad/hooks/useScratchMenus';
import { useScratchNotes } from './ScratchPad/hooks/useScratchNotes';
import { useScratchTheme } from './ScratchPad/hooks/useScratchTheme';
import { initialSpellCheckingEnabled } from './ScratchPad/spellChecking';
import { emitEvent } from '../services/appEvents';
import {
  isListDestination,
  resolveMainPaneRoute,
  type MainPaneRoute,
} from './ScratchPad/routes';
import type { SidebarGroupKey, ViewMode } from './ScratchPad/types';

const SCRATCH_PAD_OPEN_SETTINGS_EVENT = 'openSettingsMenu';
const SCRATCH_PAD_NEW_NOTE_EVENT = 'newNote';
const SCRATCH_PAD_DELETE_NOTE_EVENT = 'deleteNote';
const SCRATCH_PAD_PUT_ON_SHELF_EVENT = 'putOnShelf';
const SCRATCH_PAD_REMOVE_FROM_SHELF_EVENT = 'removeFromShelf';
const SCRATCH_PAD_QUICK_OPEN_EVENT = 'quickOpen';

export default function ScratchPad() {
  const { styles } = useStyles(stylesheet);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const [mainPaneRoute, setMainPaneRoute] = useState<MainPaneRoute>('scratch');
  const [searchText, setSearchText] = useState('');
  const [spellChecking, setSpellChecking] = useState(
    initialSpellCheckingEnabled(),
  );
  const [isQuickOpenVisible, setIsQuickOpenVisible] = useState(false);

  const scratchMenus = useScratchMenus();
  const scratchTheme = useScratchTheme({
    onCloseMenus: scratchMenus.closeMenus,
  });
  const showTextView = useCallback(() => {
    setViewMode('text');
  }, []);

  const scratchNotes = useScratchNotes({
    searchText,
    onCloseMenus: scratchMenus.closeMenus,
    onShowTextView: showTextView,
  });
  const closeScratchMenus = scratchMenus.closeMenus;
  const addScratchNote = scratchNotes.handleAddNote;
  const deleteScratchNote = scratchNotes.handleDelete;
  const selectScratchNote = scratchNotes.handleSelectNote;
  const setSelectedNoteShelved = scratchNotes.handleSetShelved;
  const selectedNoteId = scratchNotes.selectedNote?.id ?? null;

  const shelveScratchNote = useCallback(() => {
    if (selectedNoteId) setSelectedNoteShelved(selectedNoteId, true);
  }, [selectedNoteId, setSelectedNoteShelved]);

  const unshelveScratchNote = useCallback(() => {
    if (selectedNoteId) setSelectedNoteShelved(selectedNoteId, false);
  }, [selectedNoteId, setSelectedNoteShelved]);

  const showScratchPane = useCallback(() => {
    setMainPaneRoute('scratch');
  }, []);

  const showSettingsPane = useCallback(() => {
    closeScratchMenus();
    setMainPaneRoute('settings');
  }, [closeScratchMenus]);

  const handleAddNote = useCallback(async () => {
    showScratchPane();
    await addScratchNote();
    // Defer a frame so the newly mounted editor is the one that gets focus.
    requestAnimationFrame(() => emitEvent('focusNote'));
  }, [addScratchNote, showScratchPane]);

  const handleCreateFromQuickOpen = useCallback(
    async (content: string) => {
      showScratchPane();
      await addScratchNote(content);
      requestAnimationFrame(() => emitEvent('focusNote'));
    },
    [addScratchNote, showScratchPane],
  );

  const handleSelectNote = useCallback(
    (noteId: string) => {
      showScratchPane();
      selectScratchNote(noteId);
    },
    [selectScratchNote, showScratchPane],
  );

  const handleQuickOpenNote = useCallback(
    (noteId: string) => {
      handleSelectNote(noteId);
      requestAnimationFrame(() => emitEvent('focusNote'));
    },
    [handleSelectNote],
  );

  const toggleQuickOpen = useCallback(() => {
    closeScratchMenus();
    setIsQuickOpenVisible((open) => !open);
  }, [closeScratchMenus]);

  const closeQuickOpen = useCallback(() => {
    setIsQuickOpenVisible(false);
  }, []);

  const handleOpenDestination = useCallback(
    (key: SidebarGroupKey) => {
      if (!isListDestination(key)) return;

      closeScratchMenus();
      setMainPaneRoute(key);
    },
    [closeScratchMenus],
  );

  useEffect(() => {
    if (Platform.OS !== 'macos') {
      return undefined;
    }

    const { ScratchPadMenuEmitter } = NativeModules;

    if (!ScratchPadMenuEmitter) {
      return undefined;
    }

    const menuEmitter = new NativeEventEmitter(ScratchPadMenuEmitter);
    const settingsSubscription = menuEmitter.addListener(
      SCRATCH_PAD_OPEN_SETTINGS_EVENT,
      showSettingsPane,
    );
    const newNoteSubscription = menuEmitter.addListener(
      SCRATCH_PAD_NEW_NOTE_EVENT,
      handleAddNote,
    );
    const deleteNoteSubscription = menuEmitter.addListener(
      SCRATCH_PAD_DELETE_NOTE_EVENT,
      deleteScratchNote,
    );
    const putOnShelfSubscription = menuEmitter.addListener(
      SCRATCH_PAD_PUT_ON_SHELF_EVENT,
      shelveScratchNote,
    );
    const removeFromShelfSubscription = menuEmitter.addListener(
      SCRATCH_PAD_REMOVE_FROM_SHELF_EVENT,
      unshelveScratchNote,
    );
    const quickOpenSubscription = menuEmitter.addListener(
      SCRATCH_PAD_QUICK_OPEN_EVENT,
      toggleQuickOpen,
    );

    return () => {
      settingsSubscription.remove();
      newNoteSubscription.remove();
      deleteNoteSubscription.remove();
      putOnShelfSubscription.remove();
      removeFromShelfSubscription.remove();
      quickOpenSubscription.remove();
    };
  }, [
    showSettingsPane,
    handleAddNote,
    deleteScratchNote,
    shelveScratchNote,
    unshelveScratchNote,
    toggleQuickOpen,
  ]);

  // Closing the palette returns the cursor to the editor. Opening a scratch
  // from the palette focuses again once that editor has mounted.
  const wasQuickOpenVisible = useRef(false);
  useEffect(() => {
    if (wasQuickOpenVisible.current && !isQuickOpenVisible) {
      requestAnimationFrame(() => emitEvent('focusNote'));
    }

    wasQuickOpenVisible.current = isQuickOpenVisible;
  }, [isQuickOpenVisible]);

  // Keep the native Scratch menu showing the action that applies right now.
  useEffect(() => {
    if (Platform.OS !== 'macos') return;

    NativeModules.ScratchPadMenuEmitter?.setShelfState?.(
      scratchNotes.isSelectedNoteShelved,
    );
  }, [scratchNotes.isSelectedNoteShelved]);

  // The open scratch keeps its latest keystrokes in a draft until the save
  // queue commits. Quick Open reads that draft so a search finds what is on
  // screen, including text that has not been written to disk yet.
  const openScratch = scratchNotes.selectedNote;
  const quickOpenNotes = openScratch
    ? scratchNotes.notes.map((note) =>
        note.id === openScratch.id
          ? { ...note, content: openScratch.content }
          : note,
      )
    : scratchNotes.notes;

  const route = resolveMainPaneRoute(mainPaneRoute);
  const isScratchRoute = route.kind === 'scratch';
  // The editor names itself after the open scratch; every other pane is titled
  // by its route.
  const toolbarTitle = isScratchRoute
    ? scratchNotes.toolbarTitle
    : route.copy.title;

  const renderMainPane = () => {
    switch (route.kind) {
      case 'settings':
        return (
          <SettingsPane
            copy={route.copy}
            themeScheme={scratchTheme.themeScheme}
            themePersona={scratchTheme.themePersona}
            editorFont={scratchTheme.editorFont}
            editorFontSize={scratchTheme.editorFontSize}
            onChangeThemeScheme={scratchTheme.changeThemeScheme}
            onChangeThemePersona={scratchTheme.changeThemePersona}
            onChangeEditorFont={scratchTheme.changeEditorFont}
            onChangeEditorFontSize={scratchTheme.changeEditorFontSize}
            onReturnToScratch={showScratchPane}
          />
        );
      case 'list':
        return (
          <ScratchListPane
            key={`scratch-list-${route.key}`}
            copy={route.copy}
            notes={scratchNotes.destinationNotes[route.key]}
            selectedNoteId={selectedNoteId}
            showShelfAction={route.key === 'shelf'}
            isTrashView={route.key === 'trash'}
            onOpenNote={handleSelectNote}
            onRemoveFromShelf={(noteId) =>
              scratchNotes.handleSetShelved(noteId, false)
            }
            onDeleteNote={scratchNotes.handleDeleteNote}
            onRestoreNote={scratchNotes.handleRestoreNote}
            onDeleteNoteForever={scratchNotes.handleDeleteNoteForever}
            onReturnToScratch={showScratchPane}
          />
        );
      case 'scratch':
        return (
          <ScratchEditorPane
            key={`scratch-editor-${selectedNoteId ?? 'empty'}-${scratchNotes.editorResetKey}`}
            selectedNote={scratchNotes.selectedNote}
            viewMode={viewMode}
            themeMode={scratchTheme.themeMode}
            editorFont={scratchTheme.editorFont}
            editorFontSize={scratchTheme.editorFontSize}
            editorResetKey={scratchNotes.editorResetKey}
            onChangeText={scratchNotes.handleChangeText}
            onChangeEditorFont={scratchTheme.changeEditorFont}
            spellChecking={spellChecking}
            onSpellCheckingChange={setSpellChecking}
          />
        );
    }
  };

  return (
    <View style={styles.container}>
      <ScratchToolbar
        isSidebarCollapsed={isSidebarCollapsed}
        toolbarTitle={toolbarTitle}
        viewMode={viewMode}
        searchText={searchText}
        isNoteMenuOpen={scratchMenus.isNoteMenuOpen}
        isSettingsMenuOpen={scratchMenus.isSettingsMenuOpen}
        isSettingsActive={route.kind === 'settings'}
        isSelectedNoteShelved={scratchNotes.isSelectedNoteShelved}
        themeMode={scratchTheme.themeMode}
        showScratchControls={isScratchRoute}
        canNavigatePrevious={scratchNotes.canNavigatePrevious}
        canNavigateNext={scratchNotes.canNavigateNext}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        onNavigatePrevious={scratchNotes.handleNavigatePrevious}
        onNavigateNext={scratchNotes.handleNavigateNext}
        onChangeViewMode={setViewMode}
        onChangeSearchText={setSearchText}
        onToggleNoteMenu={scratchMenus.toggleNoteMenu}
        onToggleSettingsMenu={scratchMenus.toggleSettingsMenu}
        onClear={scratchNotes.handleClear}
        onDelete={scratchNotes.handleDelete}
        onToggleShelf={scratchNotes.handleToggleShelf}
        onChangeTheme={scratchTheme.changeTheme}
        onOpenQuickOpen={toggleQuickOpen}
      />

      <View style={styles.body}>
        <ScratchSidebar
          isCollapsed={isSidebarCollapsed}
          groups={scratchNotes.sidebarGroups}
          selectedNoteId={selectedNoteId}
          activeDestination={route.kind === 'list' ? route.key : null}
          filteredNoteCount={scratchNotes.filteredNoteCount}
          isSearching={searchText.trim().length > 0}
          onAddNote={handleAddNote}
          onSelectNote={handleSelectNote}
          onOpenDestination={handleOpenDestination}
        />

        {renderMainPane()}
      </View>

      {isQuickOpenVisible && (
        <QuickOpenPalette
          notes={quickOpenNotes}
          onOpenNote={handleQuickOpenNote}
          onCreateScratch={handleCreateFromQuickOpen}
          onClose={closeQuickOpen}
        />
      )}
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

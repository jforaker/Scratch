import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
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
  isSubviewRoute,
  resolveMainPaneRoute,
  type MainPaneRoute,
} from './ScratchPad/routes';
import type { SidebarGroupKey, ViewMode } from './ScratchPad/types';
import {
  emptyHistory,
  navigationAction,
  recordVisit,
  type HistoryDirection,
  type HistoryEntry,
  type NavigationHistory,
} from './ScratchPad/navigationHistory';

const SCRATCH_PAD_OPEN_SETTINGS_EVENT = 'openSettingsMenu';
const SCRATCH_PAD_NEW_NOTE_EVENT = 'newNote';
const SCRATCH_PAD_DELETE_NOTE_EVENT = 'deleteNote';
const SCRATCH_PAD_PUT_ON_SHELF_EVENT = 'putOnShelf';
const SCRATCH_PAD_REMOVE_FROM_SHELF_EVENT = 'removeFromShelf';
const SCRATCH_PAD_QUICK_OPEN_EVENT = 'quickOpen';
const SCRATCH_PAD_NAVIGATE_BACK_EVENT = 'navigateBack';
const SCRATCH_PAD_NAVIGATE_FORWARD_EVENT = 'navigateForward';

export default function ScratchPad() {
  const { styles } = useStyles(stylesheet);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const [mainPaneRoute, setMainPaneRoute] = useState<MainPaneRoute>('scratch');
  const [spellChecking, setSpellChecking] = useState(
    initialSpellCheckingEnabled(),
  );
  const [isQuickOpenVisible, setIsQuickOpenVisible] = useState(false);

  const scratchMenus = useScratchMenus();
  const scratchTheme = useScratchTheme();
  const showTextView = useCallback(() => {
    setViewMode('text');
  }, []);

  const scratchNotes = useScratchNotes({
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

  const toggleSettingsPane = useCallback(() => {
    closeScratchMenus();
    setMainPaneRoute((current) =>
      current === 'settings' ? 'scratch' : 'settings',
    );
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

  const showHistoryEntry = useCallback(
    (entry: HistoryEntry) => {
      if (entry.kind === 'scratch') {
        handleSelectNote(entry.id);
        return;
      }

      closeScratchMenus();
      setMainPaneRoute(entry.route);
    },
    [closeScratchMenus, handleSelectNote],
  );

  const navigation = useNavigationHistory({
    route: mainPaneRoute,
    selectedNoteId,
    isQuickOpenVisible,
    isScratchGone: scratchNotes.isScratchGone,
    onShowEntry: showHistoryEntry,
    onCloseQuickOpen: closeQuickOpen,
  });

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
    const navigateBackSubscription = menuEmitter.addListener(
      SCRATCH_PAD_NAVIGATE_BACK_EVENT,
      navigation.goBack,
    );
    const navigateForwardSubscription = menuEmitter.addListener(
      SCRATCH_PAD_NAVIGATE_FORWARD_EVENT,
      navigation.goForward,
    );

    return () => {
      settingsSubscription.remove();
      newNoteSubscription.remove();
      deleteNoteSubscription.remove();
      putOnShelfSubscription.remove();
      removeFromShelfSubscription.remove();
      quickOpenSubscription.remove();
      navigateBackSubscription.remove();
      navigateForwardSubscription.remove();
    };
  }, [
    showSettingsPane,
    handleAddNote,
    deleteScratchNote,
    shelveScratchNote,
    unshelveScratchNote,
    toggleQuickOpen,
    navigation.goBack,
    navigation.goForward,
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
            themePersonality={scratchTheme.themePersonality}
            editorFont={scratchTheme.editorFont}
            editorFontSize={scratchTheme.editorFontSize}
            onChangeThemeScheme={scratchTheme.changeThemeScheme}
            onChangeThemePersonality={scratchTheme.changeThemePersonality}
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
            themePersonality={scratchTheme.themePersonality}
            editorFont={scratchTheme.editorFont}
            editorFontSize={scratchTheme.editorFontSize}
            editorResetKey={scratchNotes.editorResetKey}
            onChangeText={scratchNotes.handleChangeText}
            spellChecking={spellChecking}
            onSpellCheckingChange={setSpellChecking}
            saveStatusLabel={scratchNotes.saveStatusLabel}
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
        isNoteMenuOpen={scratchMenus.isNoteMenuOpen}
        isSettingsActive={route.kind === 'settings'}
        isSelectedNoteShelved={scratchNotes.isSelectedNoteShelved}
        showScratchControls={isScratchRoute}
        canGoBack={navigation.canGoBack}
        canGoForward={navigation.canGoForward}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        onGoBack={navigation.goBack}
        onGoForward={navigation.goForward}
        onChangeViewMode={setViewMode}
        onToggleNoteMenu={scratchMenus.toggleNoteMenu}
        onToggleSettings={toggleSettingsPane}
        onClear={scratchNotes.handleClear}
        onDelete={scratchNotes.handleDelete}
        onToggleShelf={scratchNotes.handleToggleShelf}
        onOpenQuickOpen={toggleQuickOpen}
      />

      <View style={styles.body}>
        <ScratchSidebar
          isCollapsed={isSidebarCollapsed}
          groups={scratchNotes.sidebarGroups}
          selectedNoteId={selectedNoteId}
          activeDestination={route.kind === 'list' ? route.key : null}
          filteredNoteCount={scratchNotes.filteredNoteCount}
          showBackButton={isSubviewRoute(mainPaneRoute)}
          onAddNote={handleAddNote}
          onSelectNote={handleSelectNote}
          onOpenDestination={handleOpenDestination}
          onBack={showScratchPane}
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

function useNavigationHistory({
  route,
  selectedNoteId,
  isQuickOpenVisible,
  isScratchGone,
  onShowEntry,
  onCloseQuickOpen,
}: {
  route: MainPaneRoute;
  selectedNoteId: string | null;
  isQuickOpenVisible: boolean;
  isScratchGone: (noteId: string) => boolean;
  onShowEntry: (entry: HistoryEntry) => void;
  onCloseQuickOpen: () => void;
}): {
  canGoBack: boolean;
  canGoForward: boolean;
  goBack: () => void;
  goForward: () => void;
} {
  const [history, setHistory] = useState<NavigationHistory>(emptyHistory);

  useLayoutEffect(() => {
    setHistory((current) => recordVisit(current, route, selectedNoteId));
  }, [route, selectedNoteId]);

  const context = { isQuickOpenVisible, isScratchGone };
  const back = navigationAction(history, 'back', context);
  const forward = navigationAction(history, 'forward', context);
  const actionsRef = useRef({ back, forward });
  actionsRef.current = { back, forward };

  const run = useCallback(
    (direction: HistoryDirection) => {
      const action = actionsRef.current[direction];
      if (action.type === 'none') return;

      onCloseQuickOpen();
      if (action.type === 'travel') {
        setHistory(action.history);
        onShowEntry(action.destination);
      }
    },
    [onCloseQuickOpen, onShowEntry],
  );

  const goBack = useCallback(() => run('back'), [run]);
  const goForward = useCallback(() => run('forward'), [run]);

  return {
    canGoBack: back.type !== 'none',
    canGoForward: forward.type !== 'none',
    goBack,
    goForward,
  };
}

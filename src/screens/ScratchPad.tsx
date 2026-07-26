import React, { useCallback, useEffect, useState } from 'react';
import {
  NativeEventEmitter,
  NativeModules,
  Platform,
  View,
} from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { SettingsPane } from './ScratchPad/components/SettingsPane';
import { ScratchEditorPane } from './ScratchPad/components/ScratchEditorPane';
import { ScratchSidebar } from './ScratchPad/components/ScratchSidebar';
import { ScratchToolbar } from './ScratchPad/components/ScratchToolbar';
import { useScratchMenus } from './ScratchPad/hooks/useScratchMenus';
import { useScratchNotes } from './ScratchPad/hooks/useScratchNotes';
import { useScratchTheme } from './ScratchPad/hooks/useScratchTheme';
import { emitEvent } from '../services/appEvents';
import type { MainPaneRoute, ViewMode } from './ScratchPad/types';

const SCRATCH_PAD_OPEN_SETTINGS_EVENT = 'openSettingsMenu';
const SCRATCH_PAD_NEW_NOTE_EVENT = 'newNote';
const SCRATCH_PAD_DELETE_NOTE_EVENT = 'deleteNote';

export default function ScratchPad() {
  const { styles } = useStyles(stylesheet);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const [mainPaneRoute, setMainPaneRoute] = useState<MainPaneRoute>('scratch');
  const [searchText, setSearchText] = useState('');

  const scratchMenus = useScratchMenus();
  const scratchTheme = useScratchTheme({
    onCloseMenus: scratchMenus.closeMenus,
  });

  const scratchNotes = useScratchNotes({
    searchText,
    onCloseMenus: scratchMenus.closeMenus,
    onShowTextView: () => setViewMode('text'),
  });
  const closeScratchMenus = scratchMenus.closeMenus;
  const addScratchNote = scratchNotes.handleAddNote;
  const deleteScratchNote = scratchNotes.handleDelete;
  const selectScratchNote = scratchNotes.handleSelectNote;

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

  const handleSelectNote = useCallback(
    (noteId: string) => {
      showScratchPane();
      selectScratchNote(noteId);
    },
    [selectScratchNote, showScratchPane],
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

    return () => {
      settingsSubscription.remove();
      newNoteSubscription.remove();
      deleteNoteSubscription.remove();
    };
  }, [showSettingsPane, handleAddNote, deleteScratchNote]);

  const isSettingsPaneOpen = mainPaneRoute === 'settings';

  return (
    <View style={styles.container}>
      <ScratchToolbar
        isSidebarCollapsed={isSidebarCollapsed}
        toolbarTitle={
          isSettingsPaneOpen ? 'Settings' : scratchNotes.toolbarTitle
        }
        viewMode={viewMode}
        searchText={searchText}
        isNoteMenuOpen={scratchMenus.isNoteMenuOpen}
        isSettingsMenuOpen={scratchMenus.isSettingsMenuOpen}
        isSettingsActive={isSettingsPaneOpen}
        themeMode={scratchTheme.themeMode}
        showViewModeControl={!isSettingsPaneOpen}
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
        onChangeTheme={scratchTheme.changeTheme}
      />

      <View style={styles.body}>
        <ScratchSidebar
          isCollapsed={isSidebarCollapsed}
          groups={scratchNotes.sidebarGroups}
          selectedNoteId={scratchNotes.selectedNote?.id ?? null}
          filteredNoteCount={scratchNotes.filteredNoteCount}
          onAddNote={handleAddNote}
          onSelectNote={handleSelectNote}
        />

        {isSettingsPaneOpen ? (
          <SettingsPane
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
        ) : (
          <ScratchEditorPane
            selectedNote={scratchNotes.selectedNote}
            viewMode={viewMode}
            themeMode={scratchTheme.themeMode}
            editorFont={scratchTheme.editorFont}
            editorFontSize={scratchTheme.editorFontSize}
            metadataLabel={scratchNotes.metadataLabel}
            statusLabel={scratchNotes.statusLabel}
            editorResetKey={scratchNotes.editorResetKey}
            onChangeText={scratchNotes.handleChangeText}
            onChangeEditorFont={scratchTheme.changeEditorFont}
          />
        )}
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

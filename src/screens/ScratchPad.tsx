import React, { useEffect, useState } from 'react';
import { NativeEventEmitter, NativeModules, Platform, View } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { ScratchEditorPane } from './ScratchPad/components/ScratchEditorPane';
import { ScratchSidebar } from './ScratchPad/components/ScratchSidebar';
import { ScratchToolbar } from './ScratchPad/components/ScratchToolbar';
import { useScratchMenus } from './ScratchPad/hooks/useScratchMenus';
import { useScratchNotes } from './ScratchPad/hooks/useScratchNotes';
import { useScratchTheme } from './ScratchPad/hooks/useScratchTheme';
import type { ViewMode } from './ScratchPad/types';

const SCRATCH_PAD_OPEN_SETTINGS_EVENT = 'openSettingsMenu';

export default function ScratchPad() {
  const { styles } = useStyles(stylesheet);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('text');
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

  useEffect(() => {
    if (Platform.OS !== 'macos') {
      return undefined;
    }

    const { ScratchPadMenuEmitter } = NativeModules;

    if (!ScratchPadMenuEmitter) {
      return undefined;
    }

    const menuEmitter = new NativeEventEmitter(ScratchPadMenuEmitter);
    const subscription = menuEmitter.addListener(
      SCRATCH_PAD_OPEN_SETTINGS_EVENT,
      scratchMenus.openSettingsMenu,
    );

    return () => subscription.remove();
  }, [scratchMenus.openSettingsMenu]);

  return (
    <View style={styles.container}>
      <ScratchToolbar
        isSidebarCollapsed={isSidebarCollapsed}
        toolbarTitle={scratchNotes.toolbarTitle}
        viewMode={viewMode}
        searchText={searchText}
        isNoteMenuOpen={scratchMenus.isNoteMenuOpen}
        isSettingsMenuOpen={scratchMenus.isSettingsMenuOpen}
        themeMode={scratchTheme.themeMode}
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
          onAddNote={scratchNotes.handleAddNote}
          onSelectNote={scratchNotes.handleSelectNote}
        />

        <ScratchEditorPane
          selectedNote={scratchNotes.selectedNote}
          viewMode={viewMode}
          themeMode={scratchTheme.themeMode}
          metadataLabel={scratchNotes.metadataLabel}
          statusLabel={scratchNotes.statusLabel}
          editorResetKey={scratchNotes.editorResetKey}
          onChangeText={scratchNotes.handleChangeText}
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

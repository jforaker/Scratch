import React from 'react';
import { Platform, Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { ViewMode } from '../types';
import { ToolbarIconButton } from './AppControls';
import { Hoverable } from './Hoverable';
import { NoteMenu } from './NoteMenu';
import { SegmentedControl } from './SegmentedControl';

export function ScratchToolbar({
  isSidebarCollapsed,
  toolbarTitle,
  viewMode,
  isNoteMenuOpen,
  isSettingsActive,
  isSelectedNoteShelved,
  showScratchControls,
  canGoBack,
  canGoForward,
  onToggleSidebar,
  onGoBack,
  onGoForward,
  onChangeViewMode,
  onToggleNoteMenu,
  onToggleSettings,
  onClear,
  onDelete,
  onToggleShelf,
  onOpenQuickOpen,
}: {
  isSidebarCollapsed: boolean;
  toolbarTitle: string;
  viewMode: ViewMode;
  isNoteMenuOpen: boolean;
  isSettingsActive: boolean;
  isSelectedNoteShelved: boolean;
  // Scratch-only affordances: they act on the open scratch, not on a list pane.
  showScratchControls: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onToggleSidebar: () => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onChangeViewMode: (value: ViewMode) => void;
  onToggleNoteMenu: () => void;
  onToggleSettings: () => void;
  onClear: () => void;
  onDelete: () => void;
  onToggleShelf: () => void;
  onOpenQuickOpen: () => void;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const isMacOS = Platform.OS === 'macos';

  return (
    <View style={[styles.toolbar, isMacOS && styles.toolbarMacOS]}>
      <View style={styles.toolbarLeft}>
        <ToolbarIconButton
          label={isSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
          icon={isSidebarCollapsed ? 'sidebar-open' : 'sidebar-close'}
          flipX={!isSidebarCollapsed}
          onPress={onToggleSidebar}
        />
        <ToolbarIconButton
          label="Back"
          icon="chevron-left"
          disabled={!canGoBack}
          onPress={onGoBack}
        />
        <ToolbarIconButton
          label="Forward"
          icon="chevron-right"
          disabled={!canGoForward}
          onPress={onGoForward}
        />
        <View style={styles.titleMenuContainer}>
          <Text numberOfLines={1} style={styles.appTitle}>
            {toolbarTitle}
          </Text>
          {showScratchControls && (
            <ToolbarIconButton
              label="Scratch actions"
              icon="ellipsis"
              active={isNoteMenuOpen}
              onPress={onToggleNoteMenu}
            />
          )}
          {showScratchControls && isNoteMenuOpen && (
            <NoteMenu
              items={[
                {
                  label: isSelectedNoteShelved
                    ? 'Remove from Shelf'
                    : 'Put on Shelf',
                  icon: isSelectedNoteShelved ? 'unshelf' : 'shelf',
                  onPress: onToggleShelf,
                },
                { label: 'Clear Scratch', icon: 'clear', onPress: onClear },
                {
                  label: 'Move to Trash',
                  icon: 'delete',
                  destructive: true,
                  onPress: onDelete,
                },
              ]}
            />
          )}
        </View>
      </View>

      <View style={styles.toolbarCenter}>
        {showScratchControls && (
          <SegmentedControl value={viewMode} onChange={onChangeViewMode} />
        )}
      </View>

      <View style={styles.toolbarRight}>
        <Hoverable
          onPress={onOpenQuickOpen}
          activeOpacity={0.7}
          accessibilityLabel="Quick Open"
          style={styles.quickOpenButton}
          hoveredStyle={styles.quickOpenButtonHovered}
        >
          <Ionicons
            name="search-outline"
            size={15}
            color={theme.colors.textTertiary}
          />
          <Text style={styles.quickOpenLabel}>Quick Open</Text>
          <Text style={styles.quickOpenShortcut}>⌘K</Text>
        </Hoverable>
        <ToolbarIconButton
          label={isSettingsActive ? 'Close Settings' : 'Settings'}
          icon="settings"
          active={isSettingsActive}
          onPress={onToggleSettings}
        />
      </View>
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  toolbar: {
    height: theme.layout.toolbarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: theme.layout.hairlineWidth,
    borderBottomColor: theme.colors.separator,
    backgroundColor: theme.colors.toolbarBackground,
    paddingHorizontal: theme.spacing.xl,
    zIndex: 20,
  },
  // The native macOS window buttons remain real AppKit controls. Leave their
  // leading portion of the unified title bar clear so toolbar actions do not
  // sit underneath them.
  toolbarMacOS: {
    height: 52,
    paddingLeft: 84,
  },
  toolbarLeft: {
    flex: 1.35,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    position: 'relative',
    zIndex: 35,
  },
  toolbarCenter: {
    flex: 0.72,
    alignItems: 'center',
  },
  toolbarRight: {
    flex: 1.1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: theme.spacing.md,
    position: 'relative',
    zIndex: 50,
  },
  appTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  titleMenuContainer: {
    minWidth: 0,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    position: 'relative',
  },
  quickOpenButton: {
    width: 240,
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackgroundActive,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  quickOpenButtonHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  quickOpenLabel: {
    flex: 1,
    color: theme.colors.textTertiary,
    fontSize: theme.typography.toolbarFontSize,
  },
  quickOpenShortcut: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    backgroundColor: theme.colors.badgeBackground,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 5,
    paddingVertical: 2,
    overflow: 'hidden',
  },
}));

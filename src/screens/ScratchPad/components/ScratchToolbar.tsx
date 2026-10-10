import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import { THEME_OPTIONS, type ThemeMode } from '../../../constants/theme';
import type { ViewMode } from '../types';
import { MenuItem, ToolbarIconButton } from './AppControls';
import { NoteMenu } from './NoteMenu';
import { SegmentedControl } from './SegmentedControl';

export function ScratchToolbar({
  isSidebarCollapsed,
  toolbarTitle,
  viewMode,
  searchText,
  isNoteMenuOpen,
  isSettingsMenuOpen,
  isSettingsActive,
  isSelectedNoteShelved,
  themeMode,
  showScratchControls,
  canNavigatePrevious,
  canNavigateNext,
  onToggleSidebar,
  onNavigatePrevious,
  onNavigateNext,
  onChangeViewMode,
  onChangeSearchText,
  onToggleNoteMenu,
  onToggleSettingsMenu,
  onClear,
  onDelete,
  onToggleShelf,
  onChangeTheme,
  onOpenQuickOpen,
}: {
  isSidebarCollapsed: boolean;
  toolbarTitle: string;
  viewMode: ViewMode;
  searchText: string;
  isNoteMenuOpen: boolean;
  isSettingsMenuOpen: boolean;
  isSettingsActive: boolean;
  isSelectedNoteShelved: boolean;
  themeMode: ThemeMode;
  // Scratch-only affordances: they act on the open scratch, not on a list pane.
  showScratchControls: boolean;
  canNavigatePrevious: boolean;
  canNavigateNext: boolean;
  onToggleSidebar: () => void;
  onNavigatePrevious: () => void;
  onNavigateNext: () => void;
  onChangeViewMode: (value: ViewMode) => void;
  onChangeSearchText: (value: string) => void;
  onToggleNoteMenu: () => void;
  onToggleSettingsMenu: () => void;
  onClear: () => void;
  onDelete: () => void;
  onToggleShelf: () => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onOpenQuickOpen: () => void;
}) {
  const { styles, theme } = useStyles(stylesheet);

  return (
    <View style={styles.toolbar}>
      <View style={styles.toolbarLeft}>
        <ToolbarIconButton
          label={isSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
          icon={isSidebarCollapsed ? 'sidebar-open' : 'sidebar-close'}
          flipX={!isSidebarCollapsed}
          onPress={onToggleSidebar}
        />
        <ToolbarIconButton
          label="Previous scratch"
          icon="chevron-left"
          disabled={!canNavigatePrevious}
          onPress={onNavigatePrevious}
        />
        <ToolbarIconButton
          label="Next scratch"
          icon="chevron-right"
          disabled={!canNavigateNext}
          onPress={onNavigateNext}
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
        <View style={styles.searchField}>
          <Ionicons
            name="search-outline"
            size={15}
            color={theme.colors.textTertiary}
          />
          <TextInput
            value={searchText}
            onChangeText={onChangeSearchText}
            placeholder="Search"
            placeholderTextColor={theme.colors.textTertiary}
            style={styles.searchInput}
          />
          <TouchableOpacity
            onPress={onOpenQuickOpen}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Quick Open"
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          >
            <Text style={styles.searchShortcut}>⌘K</Text>
          </TouchableOpacity>
        </View>
        <ToolbarIconButton
          label="Settings"
          icon="settings"
          active={isSettingsMenuOpen || isSettingsActive}
          onPress={onToggleSettingsMenu}
        />
        {isSettingsMenuOpen && (
          <View style={styles.settingsMenu}>
            {THEME_OPTIONS.map((option) => (
              <MenuItem
                key={option.mode}
                label={option.menuLabel}
                icon="theme"
                selected={themeMode === option.mode}
                swatchColor={option.swatchColor}
                onPress={() => onChangeTheme(option.mode)}
              />
            ))}
          </View>
        )}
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
  searchField: {
    width: 240,
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.searchBackground,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.toolbarFontSize,
    padding: 0,
  },
  searchShortcut: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    backgroundColor: theme.colors.badgeBackground,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 5,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  settingsMenu: {
    position: 'absolute',
    right: 0,
    top: 38,
    width: 220,
    paddingVertical: 5,
    borderRadius: theme.radius.lg,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    backgroundColor: theme.colors.controlBackgroundActive,
    shadowColor: theme.colors.shadow,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    zIndex: 40,
  },
}));

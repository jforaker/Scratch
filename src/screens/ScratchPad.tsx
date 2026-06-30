import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  type GestureResponderEvent,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {
  createStyleSheet,
  UnistylesRuntime,
  useStyles,
} from 'react-native-unistyles';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import NativeScratchEditor from '../components/NativeScratchEditor';
import type { ThemeMode } from '../constants/theme';
import type { Note } from '../types/Note';
import {
  clearNoteContent,
  createNote,
  deleteNote,
  loadAllNotes,
  loadThemeMode,
  migrateIfNeeded,
  saveNoteColor,
  saveNoteContent,
  saveThemeMode,
} from '../services/storage';
import NativeScratchPreview from '../components/NativeScratchPreview';

const SIDEBAR_COLOR_OPTIONS = [
  '#FFF9E0',
  '#FDE8D7',
  '#F7E3FF',
  '#DDF5E8',
  '#DCEEFE',
  '#2A2A2A',
  '#35435A',
  '#2D4A3E',
] as const;

type ViewMode = 'text' | 'preview';
type SidebarGroupKey =
  | 'today'
  | 'yesterday'
  | 'past7'
  | 'later'
  | 'forgotten'
  | 'trash';

interface SidebarGroup {
  key: SidebarGroupKey;
  title: string;
  notes: Note[];
  count: number;
  separated?: boolean;
  compact?: boolean;
}

type AppStyles = Record<string, any>;
type IoniconName = React.ComponentProps<typeof Ionicons>['name'];
type IconName =
  | 'sidebar-open'
  | 'sidebar-close'
  | 'settings'
  | 'chevron-left'
  | 'chevron-right'
  | 'ellipsis'
  | 'new-scratch'
  | 'theme'
  | 'clear'
  | 'delete';

export default function ScratchPad() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('text');
  const [searchText, setSearchText] = useState('');
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [isNoteMenuOpen, setIsNoteMenuOpen] = useState(false);
  const [colorPickerNoteId, setColorPickerNoteId] = useState<string | null>(
    null,
  );
  const systemColorScheme = useColorScheme();
  const activeNoteId = selectedNoteId ?? notes[0]?.id ?? null;
  const { styles, theme } = useStyles(stylesheet);
  const sidebarProgress = useSharedValue(isSidebarCollapsed ? 1 : 0);
  const sidebarWidth = theme.layout.sidebarWidth;
  const sidebarHairlineWidth = theme.layout.hairlineWidth;

  useEffect(() => {
    sidebarProgress.value = withTiming(isSidebarCollapsed ? 1 : 0, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
  }, [isSidebarCollapsed, sidebarProgress]);

  const animatedSidebarStyle = useAnimatedStyle(() => ({
    width: sidebarWidth * (1 - sidebarProgress.value),
    borderRightWidth: sidebarHairlineWidth * (1 - sidebarProgress.value),
  }));

  const animatedSidebarContentStyle = useAnimatedStyle(() => ({
    opacity: 1 - sidebarProgress.value,
    transform: [{ translateX: -14 * sidebarProgress.value }],
  }));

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
              setColorPickerNoteId(null);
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
            setColorPickerNoteId((current) =>
              current === noteIdToDelete ? null : current,
            );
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

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(nextTheme);
    UnistylesRuntime.setTheme(nextTheme);
    saveThemeMode(nextTheme);
    setIsSettingsMenuOpen(false);
  };

  const handleSelectNoteColor = (noteId: string, color: string | null) => {
    setNotes((prev) =>
      prev.map((note) => (note.id === noteId ? { ...note, color } : note)),
    );
    setSelectedNoteId(noteId);
    setColorPickerNoteId(null);
    saveNoteColor(noteId, color);
  };

  const handleNotePressIn = (noteId: string, event: GestureResponderEvent) => {
    const mouseButton = (event.nativeEvent as { button?: number }).button;
    if (mouseButton === 2) {
      setSelectedNoteId(noteId);
      setColorPickerNoteId((current) => (current === noteId ? null : noteId));
      setIsNoteMenuOpen(false);
      setIsSettingsMenuOpen(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <View style={styles.toolbarLeft}>
          <ToolbarIconButton
            label={isSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            icon={isSidebarCollapsed ? 'sidebar-open' : 'sidebar-close'}
            onPress={() => setIsSidebarCollapsed((prev) => !prev)}
            styles={styles}
          />
          <ToolbarIconButton
            label="Previous scratch"
            icon="chevron-left"
            disabled
            styles={styles}
          />
          <ToolbarIconButton
            label="Next scratch"
            icon="chevron-right"
            disabled
            styles={styles}
          />
          <View style={styles.titleMenuContainer}>
            <Text numberOfLines={1} style={styles.appTitle}>
              {toolbarTitle}
            </Text>
            <ToolbarIconButton
              label="Scratch actions"
              icon="ellipsis"
              active={isNoteMenuOpen}
              onPress={() => {
                setIsNoteMenuOpen((prev) => !prev);
                setIsSettingsMenuOpen(false);
              }}
              styles={styles}
            />
            {isNoteMenuOpen && (
              <View style={styles.noteMenu}>
                <MenuItem
                  label="Clear Scratch"
                  icon="clear"
                  onPress={handleClear}
                  styles={styles}
                />
                <MenuItem
                  label="Delete Scratch"
                  icon="delete"
                  destructive
                  onPress={handleDelete}
                  styles={styles}
                />
              </View>
            )}
          </View>
        </View>

        <View style={styles.toolbarCenter}>
          <SegmentedControl
            value={viewMode}
            onChange={setViewMode}
            styles={styles}
          />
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
              onChangeText={setSearchText}
              placeholder="Search"
              placeholderTextColor={theme.colors.textTertiary}
              style={styles.searchInput}
            />
            <Text style={styles.searchShortcut}>⌘K</Text>
          </View>
          <ToolbarIconButton
            label="Settings"
            icon="settings"
            active={isSettingsMenuOpen}
            onPress={() => {
              setIsSettingsMenuOpen((prev) => !prev);
              setIsNoteMenuOpen(false);
            }}
            styles={styles}
          />
          {isSettingsMenuOpen && (
            <View style={styles.settingsMenu}>
              <MenuItem
                label={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
                icon="theme"
                onPress={handleToggleTheme}
                styles={styles}
              />
            </View>
          )}
        </View>
      </View>

      <View style={styles.body}>
        <Animated.View
          pointerEvents={isSidebarCollapsed ? 'none' : 'auto'}
          style={[styles.sidebarFrame, animatedSidebarStyle]}
        >
          <Animated.View style={[styles.sidebar, animatedSidebarContentStyle]}>
            <TouchableOpacity
              onPress={handleAddNote}
              activeOpacity={0.74}
              style={styles.sidebarNewButton}
            >
              <AppIcon name="new-scratch" styles={styles} />
              <Text style={styles.sidebarNewButtonText}>New Scratch</Text>
            </TouchableOpacity>
            <ScrollView
              style={styles.sidebarScroll}
              contentContainerStyle={styles.sidebarContent}
            >
              {sidebarGroups.map((group) => (
                <SidebarSection
                  key={group.key}
                  group={group}
                  selectedNoteId={selectedNote?.id ?? null}
                  colorPickerNoteId={colorPickerNoteId}
                  themeMode={themeMode}
                  onSelectNote={(noteId) => {
                    setSelectedNoteId(noteId);
                    setColorPickerNoteId(null);
                    setIsNoteMenuOpen(false);
                    setIsSettingsMenuOpen(false);
                  }}
                  onNotePressIn={handleNotePressIn}
                  onSelectNoteColor={handleSelectNoteColor}
                  styles={styles}
                />
              ))}
              {filteredNotes.length === 0 && (
                <Text style={styles.emptySidebarText}>No matches</Text>
              )}
            </ScrollView>
          </Animated.View>
        </Animated.View>

        <View style={styles.mainPane}>
          <View style={styles.editorHeader}>
            <Text style={styles.metadataText}>{metadataLabel}</Text>
          </View>

          {viewMode === 'text' ? (
            <NativeScratchEditor
              key="text-editor"
              text={selectedNote?.content ?? ''}
              onChangeText={handleChangeText}
              placeholder="Start typing..."
              fontSize={theme.typography.editorFontSize}
              lineHeight={theme.typography.editorLineHeight}
              textInsetHorizontal={theme.spacing.editorX}
              textInsetVertical={theme.spacing.editorY}
              contentMaxWidth={theme.layout.editorReadableWidth}
              darkMode={themeMode === 'dark'}
              style={styles.editor}
            />
          ) : (
            <NativeScratchPreview
              key="preview"
              text={selectedNote?.content ?? ''}
              fontSize={theme.typography.previewFontSize}
              lineHeight={theme.typography.previewLineHeight}
              textInsetHorizontal={theme.spacing.editorX}
              textInsetVertical={theme.spacing.lg}
              contentMaxWidth={theme.layout.editorReadableWidth}
              darkMode={themeMode === 'dark'}
              style={styles.editor}
            />
          )}

          <View style={styles.statusBar}>
            <Text style={styles.statusText}>{statusLabel}</Text>
            <Text style={styles.statusText}>No Changes</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function ToolbarIconButton({
  label,
  icon,
  onPress,
  disabled = false,
  active = false,
  styles,
}: {
  label: string;
  icon: IconName;
  onPress?: () => void;
  disabled?: boolean;
  active?: boolean;
  styles: AppStyles;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.68}
      style={[
        styles.toolbarIconButton,
        active && styles.toolbarIconButtonActive,
        disabled && styles.toolbarIconButtonDisabled,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <AppIcon name={icon} disabled={disabled} styles={styles} />
    </TouchableOpacity>
  );
}

function MenuItem({
  label,
  icon,
  onPress,
  destructive = false,
  styles,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  destructive?: boolean;
  styles: AppStyles;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.74}
      style={styles.menuItem}
    >
      <AppIcon name={icon} destructive={destructive} styles={styles} />
      <Text style={[styles.menuItemText, destructive && styles.menuItemDanger]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function AppIcon({
  name,
  disabled = false,
  destructive = false,
  styles,
}: {
  name: IconName;
  disabled?: boolean;
  destructive?: boolean;
  styles: AppStyles;
}) {
  const icon = getIonicon(name);
  const color = destructive
    ? styles.iconDanger.color
    : disabled
    ? styles.iconDisabled.color
    : styles.iconDefault.color;

  return (
    <Ionicons
      name={icon.name}
      size={icon.size}
      color={color}
      style={styles.appIcon}
    />
  );
}

function getIonicon(name: IconName): { name: IoniconName; size: number } {
  switch (name) {
    case 'sidebar-open':
      return { name: 'reader-outline', size: 18 };
    case 'sidebar-close':
      return { name: 'reader-outline', size: 18 };
    case 'settings':
      return { name: 'settings-outline', size: 18 };
    case 'chevron-left':
      return { name: 'chevron-back', size: 20 };
    case 'chevron-right':
      return { name: 'chevron-forward', size: 20 };
    case 'ellipsis':
      return { name: 'ellipsis-horizontal', size: 19 };
    case 'new-scratch':
      return { name: 'create-outline', size: 21 };
    case 'theme':
      return { name: 'contrast-outline', size: 17 };
    case 'clear':
      return { name: 'backspace-outline', size: 17 };
    case 'delete':
      return { name: 'trash-outline', size: 17 };
  }
}

function SegmentedControl({
  value,
  onChange,
  styles,
}: {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
  styles: AppStyles;
}) {
  return (
    <View style={styles.segmentedControl}>
      {(['text', 'preview'] as const).map((mode) => {
        const isActive = value === mode;
        return (
          <TouchableOpacity
            key={mode}
            onPress={() => onChange(mode)}
            style={[
              styles.segmentedOption,
              isActive && styles.segmentedOptionActive,
            ]}
          >
            <Text
              style={[
                styles.segmentedOptionText,
                isActive && styles.segmentedOptionTextActive,
              ]}
            >
              {mode === 'text' ? 'Text' : 'Preview'}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function SidebarSection({
  group,
  selectedNoteId,
  colorPickerNoteId,
  themeMode,
  onSelectNote,
  onNotePressIn,
  onSelectNoteColor,
  styles,
}: {
  group: SidebarGroup;
  selectedNoteId: string | null;
  colorPickerNoteId: string | null;
  themeMode: ThemeMode;
  onSelectNote: (noteId: string) => void;
  onNotePressIn: (noteId: string, event: GestureResponderEvent) => void;
  onSelectNoteColor: (noteId: string, color: string | null) => void;
  styles: AppStyles;
}) {
  return (
    <View
      style={[
        styles.sidebarSection,
        group.compact && styles.sidebarSectionCompact,
        group.separated && styles.sectionRule,
        group.compact && group.separated && styles.sectionRuleCompact,
      ]}
    >
      <View
        style={[
          styles.sectionHeader,
          group.compact && styles.sectionHeaderCompact,
        ]}
      >
        <Text style={styles.sectionTitle}>{group.title}</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{group.count}</Text>
        </View>
      </View>

      {!group.compact &&
        group.notes.map((note) => (
          <View key={note.id}>
            <SidebarNoteRow
              note={note}
              isSelected={note.id === selectedNoteId}
              themeMode={themeMode}
              onPress={() => onSelectNote(note.id)}
              onPressIn={(event) => onNotePressIn(note.id, event)}
              styles={styles}
            />
            {colorPickerNoteId === note.id && (
              <View style={styles.noteColorPickerRow}>
                {SIDEBAR_COLOR_OPTIONS.map((color) => {
                  const isSelectedColor =
                    color.toLowerCase() === note.color?.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={`${note.id}-${color}`}
                      onPress={() => onSelectNoteColor(note.id, color)}
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: color },
                        isSelectedColor && styles.colorSwatchSelected,
                      ]}
                    />
                  );
                })}
                <TouchableOpacity
                  onPress={() => onSelectNoteColor(note.id, null)}
                  style={styles.resetColorButton}
                >
                  <Text style={styles.resetColorText}>Default</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}
    </View>
  );
}

function SidebarNoteRow({
  note,
  isSelected,
  themeMode,
  onPress,
  onPressIn,
  styles,
}: {
  note: Note;
  isSelected: boolean;
  themeMode: ThemeMode;
  onPress: () => void;
  onPressIn: (event: GestureResponderEvent) => void;
  styles: AppStyles;
}) {
  const hasCustomColor = Boolean(note.color);
  const dotColor = note.color ?? 'transparent';
  const title = getSidebarTitle(note);
  const dateLabel = formatSidebarDateLabel(note);

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={onPressIn}
      style={[styles.noteRow, isSelected && styles.noteRowSelected]}
    >
      <Text style={styles.noteTime} numberOfLines={1}>
        {dateLabel}
      </Text>
      <View
        style={[
          styles.noteColorDot,
          hasCustomColor && { backgroundColor: dotColor },
          hasCustomColor && themeMode === 'dark' && styles.noteColorDotDark,
        ]}
      />
      <Text
        numberOfLines={1}
        style={[styles.noteTitle, isSelected && styles.noteTitleSelected]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.windowBackground,
  },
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
  toolbarIconButton: {
    width: theme.layout.iconButtonSize,
    height: theme.layout.iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: 'transparent',
  },
  toolbarIconButtonActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  toolbarIconButtonDisabled: {
    opacity: 0.38,
  },
  appIcon: {
    width: 22,
    textAlign: 'center',
  },
  iconDefault: {
    color: theme.colors.textSecondary,
  },
  iconDisabled: {
    color: theme.colors.textTertiary,
  },
  iconDanger: {
    color: theme.colors.destructive,
  },
  toolbarDivider: {
    width: theme.layout.hairlineWidth,
    height: 24,
    backgroundColor: theme.colors.separatorStrong,
    marginHorizontal: theme.spacing.xs,
  },
  titleMenuContainer: {
    minWidth: 0,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    position: 'relative',
  },
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.controlBackground,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  segmentedOption: {
    minWidth: 76,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  segmentedOptionActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  segmentedOptionText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.toolbarFontSize,
    fontWeight: '500',
  },
  segmentedOptionTextActive: {
    color: theme.colors.textPrimary,
    fontWeight: '600',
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
    width: 184,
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
  noteMenu: {
    position: 'absolute',
    left: 0,
    top: 34,
    width: 196,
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
    zIndex: 45,
  },
  menuItem: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.md,
    marginHorizontal: 5,
    paddingHorizontal: theme.spacing.md,
  },
  menuItemText: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sidebarFontSize,
  },
  menuItemDanger: {
    color: theme.colors.destructive,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    zIndex: 0,
  },
  sidebarFrame: {
    flexShrink: 0,
    overflow: 'hidden',
    backgroundColor: theme.colors.sidebarBackground,
    borderRightWidth: theme.layout.hairlineWidth,
    borderRightColor: theme.colors.separator,
  },
  sidebar: {
    width: theme.layout.sidebarWidth,
    flex: 1,
    paddingTop: theme.spacing.md,
  },
  sidebarScroll: {
    flex: 1,
  },
  sidebarContent: {
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
  },
  sidebarNewButton: {
    height: 34,
    marginHorizontal: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  sidebarNewButtonText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sidebarFontSize,
    fontWeight: '600',
  },
  sidebarSection: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  sidebarSectionCompact: {
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.xs,
  },
  sectionRule: {
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.xl2,
  },
  sectionRuleCompact: {
    marginTop: theme.spacing.xs,
    paddingTop: theme.spacing.md,
  },
  sectionHeader: {
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  sectionHeaderCompact: {
    marginBottom: 0,
  },
  sectionTitle: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.sectionFontSize,
    fontWeight: '600',
    letterSpacing: 0,
  },
  countBadge: {
    minWidth: 20,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.badgeBackground,
    paddingHorizontal: theme.spacing.xs,
  },
  countBadgeText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '500',
  },
  noteRow: {
    height: theme.layout.noteRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.xs,
  },
  noteRowSelected: {
    backgroundColor: theme.colors.selectionBackground,
  },
  noteTime: {
    width: theme.layout.noteTimeWidth,
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
  },
  noteColorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: theme.spacing.sm,
  },
  noteColorDotDark: {
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.separatorStrong,
  },
  noteTitle: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sidebarFontSize,
    lineHeight: 17,
  },
  noteTitleSelected: {
    fontWeight: '600',
  },
  emptySidebarText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.sidebarFontSize,
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
  },
  noteColorPickerRow: {
    marginHorizontal: theme.spacing.sm,
    marginVertical: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.separator,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.controlBackground,
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSwatchSelected: {
    borderColor: theme.colors.textPrimary,
  },
  resetColorButton: {
    height: 22,
    borderRadius: 11,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetColorText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  mainPane: {
    flex: 1,
    backgroundColor: theme.colors.editorBackground,
  },
  editorHeader: {
    minHeight: 52,
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing.editorX,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.editorBackground,
  },
  metadataText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.metadataFontSize,
    fontWeight: '500',
  },
  editor: {
    flex: 1,
    backgroundColor: theme.colors.editorBackground,
  },
  statusBar: {
    height: theme.layout.statusBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
    backgroundColor: theme.colors.statusBackground,
    paddingHorizontal: theme.spacing.editorX,
  },
  statusText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '500',
  },
}));

function buildSidebarGroups(notes: Note[]): SidebarGroup[] {
  const buckets: Record<Exclude<SidebarGroupKey, 'trash'>, Note[]> = {
    today: [],
    yesterday: [],
    past7: [],
    later: [],
    forgotten: [],
  };

  const now = Date.now();
  const todayStart = startOfDay(now);
  const yesterdayStart = todayStart - dayMs();
  const pastSevenStart = todayStart - dayMs() * 6;

  notes.forEach((note) => {
    const timestamp = getNoteTimestamp(note);
    const isEmpty = note.content.trim().length === 0;

    if (timestamp >= todayStart) {
      buckets.today.push(note);
    } else if (timestamp >= yesterdayStart) {
      buckets.yesterday.push(note);
    } else if (timestamp >= pastSevenStart) {
      buckets.past7.push(note);
    } else if (isEmpty) {
      buckets.forgotten.push(note);
    } else {
      buckets.later.push(note);
    }
  });

  return [
    {
      key: 'today',
      title: 'Today',
      notes: buckets.today,
      count: buckets.today.length,
    },
    {
      key: 'yesterday',
      title: 'Yesterday',
      notes: buckets.yesterday,
      count: buckets.yesterday.length,
      separated: true,
      compact: buckets.yesterday.length === 0,
    },
    {
      key: 'past7',
      title: 'Past 7 Days',
      notes: buckets.past7,
      count: buckets.past7.length,
      separated: true,
      compact: buckets.past7.length === 0,
    },
    {
      key: 'later',
      title: 'Later',
      notes: buckets.later,
      count: buckets.later.length,
      separated: true,
      compact: buckets.later.length === 0,
    },
    {
      key: 'forgotten',
      title: 'Forgotten',
      notes: buckets.forgotten,
      count: buckets.forgotten.length,
      compact: buckets.forgotten.length === 0,
    },
    {
      key: 'trash',
      title: 'Trash',
      notes: [],
      count: 0,
      compact: true,
    },
  ];
}

function sortNotesByTimestamp(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => getNoteTimestamp(b) - getNoteTimestamp(a));
}

function getNoteTimestamp(note: Note): number {
  return note.updatedAt || note.createdAt || Date.now();
}

function getSidebarTitle(note: Note): string {
  const firstLine = note.content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (!firstLine) return 'Untitled scratch';

  const stripped = firstLine
    .replace(/^#{1,6}\s+/, '')
    .replace(/^>\s+/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/^`{1,3}/, '')
    .trim();

  return stripped.length > 0 ? stripped : 'Untitled scratch';
}

function formatSidebarDateLabel(note: Note): string {
  const timestamp = getNoteTimestamp(note);
  const todayStart = startOfDay(Date.now());
  const yesterdayStart = todayStart - dayMs();

  if (timestamp >= yesterdayStart) return formatTime(timestamp);

  return weekdayLabel(timestamp);
}

function formatMetadata(note: Note): string {
  const timestamp = getNoteTimestamp(note);
  const date = new Date(timestamp);
  const datePrefix =
    startOfDay(timestamp) === startOfDay(Date.now())
      ? `Today, ${formatFullDate(timestamp)}`
      : `${monthName(
          date.getMonth(),
        )} ${date.getDate()}, ${date.getFullYear()}`;

  return `${datePrefix} • ${formatTime(timestamp)} • ~${countWords(
    note.content,
  )} words`;
}

function formatStatus(content: string): string {
  const lines = content.split(/\r?\n/);
  const line = lines.length;
  const column = (lines[lines.length - 1]?.length ?? 0) + 1;
  return `Ln ${line}, Col ${column} • Plain Text • LF • UTF-8`;
}

function countWords(content: string): number {
  const words = content.trim().match(/\S+/g);
  return words ? words.length : 0;
}

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function dayMs(): number {
  return 24 * 60 * 60 * 1000;
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const hour12 = hours % 12 || 12;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${hour12}:${minutes} ${suffix}`;
}

function formatFullDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${monthName(
    date.getMonth(),
  )} ${date.getDate()}, ${date.getFullYear()}`;
}

function monthName(index: number): string {
  return [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ][index];
}

function weekdayLabel(timestamp: number): string {
  const date = new Date(timestamp);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
}

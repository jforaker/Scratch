import React, { useCallback, useEffect, useMemo } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Hoverable } from './Hoverable';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { Note } from '../../../types/Note';
import { useScrollFix } from '../hooks/useScrollFix';
import { formatSidebarDateLabel, getCompactSidebarTitle } from '../noteUtils';
import type { SidebarGroup, SidebarGroupKey } from '../types';
import { AppIcon } from './AppControls';

export function ScratchSidebar({
  isCollapsed,
  groups,
  selectedNoteId,
  activeDestination,
  filteredNoteCount,
  showBackButton,
  onAddNote,
  onSelectNote,
  onOpenDestination,
  onBack,
}: {
  isCollapsed: boolean;
  groups: SidebarGroup[];
  selectedNoteId: string | null;
  activeDestination: SidebarGroupKey | null;
  filteredNoteCount: number;
  showBackButton: boolean;
  onAddNote: () => void;
  onSelectNote: (noteId: string) => void;
  onOpenDestination: (key: SidebarGroupKey) => void;
  onBack: () => void;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const scrollFix = useScrollFix();
  const sidebarProgress = useSharedValue(isCollapsed ? 1 : 0);
  const sidebarWidth = theme.layout.sidebarWidth;
  const sidebarHairlineWidth = theme.layout.hairlineWidth;

  const [listGroups, destinationGroups] = useMemo(() => {
    return [
      groups.filter((group) => !group.destination),
      groups.filter((group) => group.destination),
    ];
  }, [groups]);

  useEffect(() => {
    sidebarProgress.value = withTiming(isCollapsed ? 1 : 0, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
  }, [isCollapsed, sidebarProgress]);

  const animatedSidebarStyle = useAnimatedStyle(() => ({
    width: sidebarWidth * (1 - sidebarProgress.value),
    borderRightWidth: sidebarHairlineWidth * (1 - sidebarProgress.value),
  }));

  const animatedSidebarContentStyle = useAnimatedStyle(() => ({
    opacity: 1 - sidebarProgress.value,
    transform: [{ translateX: -14 * sidebarProgress.value }],
  }));

  return (
    <Animated.View
      pointerEvents={isCollapsed ? 'none' : 'auto'}
      style={[styles.sidebarFrame, animatedSidebarStyle]}
    >
      <Animated.View style={[styles.sidebar, animatedSidebarContentStyle]}>
        <Hoverable
          onPress={onAddNote}
          activeOpacity={0.74}
          style={styles.sidebarNewButton}
          hoveredStyle={styles.sidebarNewButtonHovered}
        >
          <AppIcon name="new-scratch" />
          <Text style={styles.sidebarNewButtonText}>New Scratch</Text>
        </Hoverable>
        <ScrollView
          onLayout={scrollFix.onLayout}
          style={styles.sidebarScroll}
          contentContainerStyle={[styles.sidebarContent, scrollFix.style]}
          showsVerticalScrollIndicator
        >
          {listGroups.map((group) => (
            <SidebarSection
              key={group.key}
              group={group}
              selectedNoteId={selectedNoteId}
              onSelectNote={onSelectNote}
              onOpenDestination={onOpenDestination}
            />
          ))}

          {destinationGroups.length > 0 && (
            <View style={[styles.sidebarSection, styles.librarySection]}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Library</Text>
              </View>
              {destinationGroups.map((group) => (
                <DestinationRow
                  key={group.key}
                  group={group}
                  isActive={activeDestination === group.key}
                  onOpen={onOpenDestination}
                />
              ))}
            </View>
          )}

          {filteredNoteCount === 0 && (
            <Text style={styles.emptySidebarText}>No matches</Text>
          )}
        </ScrollView>
        {showBackButton && (
          <View style={styles.sidebarFooter}>
            <Hoverable
              onPress={onBack}
              activeOpacity={0.74}
              accessibilityLabel="Back to scratch"
              style={styles.sidebarBackButton}
              hoveredStyle={styles.sidebarBackButtonHovered}
            >
              <Ionicons
                name="chevron-back"
                size={16}
                color={theme.colors.textSecondary}
              />
              <Text style={styles.sidebarBackButtonText}>Back</Text>
            </Hoverable>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

function SidebarSection({
  group,
  selectedNoteId,
  onSelectNote,
  onOpenDestination,
}: {
  group: SidebarGroup;
  selectedNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  onOpenDestination: (key: SidebarGroupKey) => void;
}) {
  const { styles } = useStyles(stylesheet);
  const previewLimit = group.previewLimit;
  const visibleNotes = previewLimit
    ? group.notes.slice(0, previewLimit)
    : group.notes;
  const hiddenCount = group.notes.length - visibleNotes.length;
  // Every timeline/shelf heading opens its own full list view, mirroring the
  // Library destinations below.
  const opensOwnView = true;

  return (
    <View
      style={[
        styles.sidebarSection,
        group.compact && styles.sidebarSectionCompact,
        group.separated && styles.sectionRule,
        group.compact && group.separated && styles.sectionRuleCompact,
      ]}
    >
      <Hoverable
        disabled={!opensOwnView}
        onPress={() => onOpenDestination(group.key)}
        activeOpacity={0.68}
        accessibilityRole={opensOwnView ? 'button' : undefined}
        accessibilityLabel={
          opensOwnView ? `${group.title}, ${group.count} scratches` : undefined
        }
        style={[
          styles.sectionHeader,
          group.compact && styles.sectionHeaderCompact,
        ]}
        hoveredStyle={styles.sectionHeaderHovered}
      >
        <Text style={styles.sectionTitle}>{group.title}</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{group.count}</Text>
        </View>
      </Hoverable>

      {visibleNotes.map((note) => (
        <SidebarNoteRow
          key={note.id}
          note={note}
          isSelected={note.id === selectedNoteId}
          onSelectNote={onSelectNote}
        />
      ))}

      {hiddenCount > 0 && (
        <Hoverable
          onPress={() => onOpenDestination(group.key)}
          activeOpacity={0.68}
          accessibilityLabel={`Show all ${group.count} shelved scratches`}
          style={styles.showAllRow}
          hoveredStyle={styles.showAllRowHovered}
        >
          <Text style={styles.showAllText}>Show all…</Text>
        </Hoverable>
      )}
    </View>
  );
}

function DestinationRow({
  group,
  isActive,
  onOpen,
}: {
  group: SidebarGroup;
  isActive: boolean;
  onOpen: (key: SidebarGroupKey) => void;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <Hoverable
      onPress={() => onOpen(group.key)}
      activeOpacity={0.68}
      accessibilityLabel={`${group.title}, ${group.count} scratches`}
      accessibilityState={{ selected: isActive }}
      style={[styles.noteRow, isActive && styles.noteRowSelected]}
      hoveredStyle={!isActive && styles.noteRowHovered}
    >
      <Text
        numberOfLines={1}
        style={[styles.destinationTitle, isActive && styles.noteTitleSelected]}
      >
        {group.title}
      </Text>
      <Text
        style={[
          styles.destinationCount,
          isActive && styles.destinationCountSelected,
        ]}
      >
        {group.count}
      </Text>
    </Hoverable>
  );
}

const SidebarNoteRow = React.memo(function SidebarNoteRow({
  note,
  isSelected,
  onSelectNote,
}: {
  note: Note;
  isSelected: boolean;
  onSelectNote: (noteId: string) => void;
}) {
  const { styles } = useStyles(stylesheet);
  const title = getCompactSidebarTitle(note);
  const dateLabel = formatSidebarDateLabel(note);
  const handleSelect = useCallback(() => {
    onSelectNote(note.id);
  }, [note.id, onSelectNote]);
  const isMacOS = Platform.OS === 'macos';

  return (
    <Hoverable
      onPress={isMacOS ? undefined : handleSelect}
      onPressIn={isMacOS ? handleSelect : undefined}
      onAccessibilityTap={isMacOS ? handleSelect : undefined}
      accessibilityLabel={title}
      accessibilityState={{ selected: isSelected }}
      style={[styles.noteRow, isSelected && styles.noteRowSelected]}
      hoveredStyle={!isSelected && styles.noteRowHovered}
    >
      <Text
        style={[styles.noteTime, isSelected && styles.noteTimeSelected]}
        numberOfLines={1}
      >
        {dateLabel}
      </Text>
      <Text
        numberOfLines={1}
        style={[styles.noteTitle, isSelected && styles.noteTitleSelected]}
      >
        {title}
      </Text>
    </Hoverable>
  );
});

const stylesheet = createStyleSheet((theme) => ({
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
    flexGrow: 1,
  },
  sidebarNewButton: {
    height: 34,
    marginHorizontal: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  sidebarNewButtonHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  sidebarBackButtonHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  sidebarFooter: {
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  sidebarBackButton: {
    height: 34,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  sidebarBackButtonText: {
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
    paddingHorizontal: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  sectionHeaderCompact: {
    marginBottom: 0,
  },
  sectionHeaderHovered: {
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.controlBackground,
  },
  librarySection: {
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.xl2,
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
    paddingHorizontal: theme.spacing.sm,
  },
  noteRowSelected: {
    backgroundColor: theme.colors.selectionBackground,
  },
  noteRowHovered: {
    backgroundColor: theme.colors.controlBackground,
  },
  noteTime: {
    width: theme.layout.noteTimeWidth,
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
  },
  noteTimeSelected: {
    color: theme.colors.accent,
    fontWeight: '600',
  },
  noteTitle: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sidebarFontSize,
    lineHeight: 17,
  },
  noteTitleSelected: {
    color: theme.colors.accent,
    fontWeight: '600',
  },
  destinationTitle: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.sidebarFontSize,
    lineHeight: 17,
  },
  destinationCount: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.captionFontSize,
    fontVariant: ['tabular-nums'],
  },
  destinationCountSelected: {
    color: theme.colors.accent,
    fontWeight: '600',
  },
  showAllRow: {
    height: theme.layout.noteRowHeight,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingLeft: theme.layout.noteTimeWidth + theme.spacing.sm,
  },
  showAllRowHovered: {
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.controlBackground,
  },
  showAllText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.sidebarFontSize,
    lineHeight: 17,
  },
  emptySidebarText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.sidebarFontSize,
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.md,
  },
}));

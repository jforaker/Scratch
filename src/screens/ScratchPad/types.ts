import type { ThemeMode } from '../../constants/theme';
import type { Note } from '../../types/Note';

export type ViewMode = 'text' | 'preview';
export type MainPaneRoute = 'scratch' | 'settings';

export type SidebarGroupKey =
  'today' | 'yesterday' | 'past7' | 'later' | 'forgotten' | 'trash';

export interface SidebarGroup {
  key: SidebarGroupKey;
  title: string;
  notes: Note[];
  count: number;
  separated?: boolean;
  compact?: boolean;
}

export type IconName =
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

export interface SidebarSelectionHandler {
  (noteId: string): void;
}

export type ScratchThemeMode = ThemeMode;

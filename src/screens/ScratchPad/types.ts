import type { ThemeMode } from '../../constants/theme';
import type { Note } from '../../types/Note';

export type ViewMode = 'text' | 'preview';

export type SidebarGroupKey =
  'today' | 'yesterday' | 'past7' | 'shelf' | 'archive' | 'forgotten' | 'trash';

export interface SidebarGroup {
  key: SidebarGroupKey;
  title: string;
  notes: Note[];
  count: number;
  separated?: boolean;
  compact?: boolean;
  // Library rows collapse to a single destination instead of listing notes.
  destination?: boolean;
  // Shelf previews a handful of rows and defers the rest to its own view.
  previewLimit?: number;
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
  | 'delete'
  | 'shelf'
  | 'unshelf'
  | 'archive'
  | 'forgotten'
  | 'open'
  | 'finder'
  | 'restore';

export interface SidebarSelectionHandler {
  (noteId: string): void;
}

export type ScratchThemeMode = ThemeMode;

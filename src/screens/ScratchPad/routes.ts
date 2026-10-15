// Every destination the main pane can show, and the copy that goes with it.
import type { SidebarGroupKey } from './types';

// Every sidebar group doubles as a destination that opens a full list of its
// scratches in the main pane.
export type ListDestinationKey = SidebarGroupKey;

export type MainPaneRoute = 'scratch' | 'settings' | ListDestinationKey;

export interface MainPaneCopy {
  title: string;
  subtitle: string;
}

export interface ListPaneCopy extends MainPaneCopy {
  emptyTitle: string;
  emptyDetail: string;
}

// One variant per kind of main pane, so the screen renders from a single switch.
export type ResolvedMainPaneRoute =
  | { kind: 'scratch' }
  | { kind: 'settings'; copy: MainPaneCopy }
  | { kind: 'list'; key: ListDestinationKey; copy: ListPaneCopy };

const MAIN_PANE_ROUTES: Record<MainPaneRoute, ResolvedMainPaneRoute> = {
  scratch: { kind: 'scratch' },
  settings: {
    kind: 'settings',
    copy: {
      title: 'Settings',
      subtitle: 'Changes apply immediately. There is no Save button.',
    },
  },
  today: {
    kind: 'list',
    key: 'today',
    copy: {
      title: 'Today',
      subtitle: 'Scratches from today.',
      emptyTitle: 'Nothing today yet.',
      emptyDetail: 'Scratches you write today will appear here.',
    },
  },
  yesterday: {
    kind: 'list',
    key: 'yesterday',
    copy: {
      title: 'Yesterday',
      subtitle: 'Scratches from yesterday.',
      emptyTitle: 'Nothing from yesterday.',
      emptyDetail: 'Scratches from yesterday will appear here.',
    },
  },
  past7: {
    kind: 'list',
    key: 'past7',
    copy: {
      title: 'Past 7 Days',
      subtitle: 'Scratches from the past week.',
      emptyTitle: 'Nothing from the past week.',
      emptyDetail: 'Scratches from the past 7 days will appear here.',
    },
  },
  shelf: {
    kind: 'list',
    key: 'shelf',
    copy: {
      title: 'Shelf',
      subtitle: 'Scratches you chose to keep nearby.',
      emptyTitle: 'Nothing here yet.',
      emptyDetail:
        'Put a scratch on the Shelf when you want to keep it nearby.',
    },
  },
  archive: {
    kind: 'list',
    key: 'archive',
    copy: {
      title: 'Archive',
      subtitle: 'Older scratches, kept safely out of the way.',
      emptyTitle: 'Nothing archived yet.',
      emptyDetail: 'Older scratches will appear here automatically.',
    },
  },
  forgotten: {
    kind: 'list',
    key: 'forgotten',
    copy: {
      title: 'Forgotten',
      subtitle: 'Empty scratches that aged out on their own.',
      emptyTitle: 'Nothing forgotten.',
      emptyDetail: 'Untouched, empty scratches will collect here.',
    },
  },
  trash: {
    kind: 'list',
    key: 'trash',
    copy: {
      title: 'Trash',
      subtitle: 'Scratches you removed. Put one back any time.',
      emptyTitle: 'Trash is empty.',
      emptyDetail: 'Scratches you move to the Trash will appear here.',
    },
  },
};

export function resolveMainPaneRoute(
  route: MainPaneRoute,
): ResolvedMainPaneRoute {
  return MAIN_PANE_ROUTES[route];
}

export function isListDestination(key: string): key is ListDestinationKey {
  return MAIN_PANE_ROUTES[key as MainPaneRoute]?.kind === 'list';
}

// Every route except the open scratch is a subview: Settings and each list
// destination show a Back button that returns to the open scratch.
export function isSubviewRoute(route: MainPaneRoute): boolean {
  return route !== 'scratch';
}

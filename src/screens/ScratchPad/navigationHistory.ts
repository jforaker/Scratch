import type { MainPaneRoute } from './routes';

type PaneRoute = Exclude<MainPaneRoute, 'scratch'>;

export type HistoryEntry =
  { kind: 'scratch'; id: string } | { kind: 'pane'; route: PaneRoute };

export type HistoryDirection = 'back' | 'forward';

export type NavigationHistory =
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'trail';
      readonly entries: readonly [HistoryEntry, ...HistoryEntry[]];
      readonly index: number;
    };

export const emptyHistory: NavigationHistory = { kind: 'empty' };

export interface NavigationContext {
  isQuickOpenVisible: boolean;
  isScratchGone: (noteId: string) => boolean;
}

export type NavigationAction =
  | { type: 'closeQuickOpen' }
  | { type: 'travel'; history: NavigationHistory; destination: HistoryEntry }
  | { type: 'none' };

const maxHistoryEntries = 50;

export function recordVisit(
  history: NavigationHistory,
  route: MainPaneRoute,
  selectedNoteId: string | null,
): NavigationHistory {
  const entry = entryFor(route, selectedNoteId);
  if (entry === null) return history;

  if (history.kind === 'trail') {
    const current = history.entries[history.index];
    if (isSameEntry(current, entry)) return history;
    return trailWith(history.entries.slice(0, history.index + 1), entry);
  }

  return trailWith([], entry);
}

export function navigationAction(
  history: NavigationHistory,
  direction: HistoryDirection,
  context: NavigationContext,
): NavigationAction {
  if (direction === 'back' && context.isQuickOpenVisible) {
    return { type: 'closeQuickOpen' };
  }
  if (history.kind === 'empty') return { type: 'none' };

  const found = findDestination(history, direction, context.isScratchGone);
  if (found === null) return { type: 'none' };

  return {
    type: 'travel',
    history: { kind: 'trail', entries: history.entries, index: found.index },
    destination: found.entry,
  };
}

function entryFor(
  route: MainPaneRoute,
  selectedNoteId: string | null,
): HistoryEntry | null {
  if (route === 'scratch') {
    if (selectedNoteId === null) return null;
    return { kind: 'scratch', id: selectedNoteId };
  }

  return { kind: 'pane', route };
}

function isSameEntry(a: HistoryEntry, b: HistoryEntry): boolean {
  if (a.kind === 'scratch' || b.kind === 'scratch') {
    return a.kind === 'scratch' && b.kind === 'scratch' && a.id === b.id;
  }

  return a.route === b.route;
}

function trailWith(
  kept: readonly HistoryEntry[],
  entry: HistoryEntry,
): NavigationHistory {
  const start = Math.max(0, kept.length - (maxHistoryEntries - 1));
  const [first, ...rest] = [...kept.slice(start), entry];
  return {
    kind: 'trail',
    entries: [first, ...rest],
    index: rest.length,
  };
}

function findDestination(
  history: Extract<NavigationHistory, { kind: 'trail' }>,
  direction: HistoryDirection,
  isScratchGone: (noteId: string) => boolean,
): { index: number; entry: HistoryEntry } | null {
  const current = history.entries[history.index];
  const step = direction === 'back' ? -1 : 1;

  for (
    let index = history.index + step;
    index >= 0 && index < history.entries.length;
    index += step
  ) {
    const entry = history.entries[index];
    if (entry.kind === 'scratch' && isScratchGone(entry.id)) continue;
    if (isSameEntry(entry, current)) continue;
    return { index, entry };
  }

  return null;
}

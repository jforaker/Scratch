import type { Note } from '../../types/Note';
import {
  formatSidebarDateLabel,
  getNoteCategory,
  getNoteSnippet,
  getNoteTimestamp,
  getSidebarTitle,
  isTrashed,
} from './noteUtils';
import type { SidebarGroupKey } from './types';

// Recent scratches shown before the user has typed anything, and the cap on
// matches once they have. The "new scratch" action sits below this list.
export const quickOpenResultLimit = 8;

const commandTitleCharacterLimit = 42;
const commandContentCharacterLimit = 240;

const locationLabels: Record<SidebarGroupKey, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  past7: 'Past 7 Days',
  shelf: 'Shelf',
  archive: 'Archive',
  forgotten: 'Forgotten',
  trash: 'Trash',
};

export interface QuickOpenScratchResult {
  kind: 'scratch';
  id: string;
  title: string;
  snippet: string;
  location: string;
  dateLabel: string;
}

export interface QuickOpenCommandResult {
  kind: 'command';
  id: 'new-scratch';
  title: string;
  detail: string;
  // Seed text for the new scratch. Empty when the query is blank.
  content: string;
}

export type QuickOpenResult = QuickOpenScratchResult | QuickOpenCommandResult;

// Trashed scratches stay out of the palette; restoring them belongs to Trash.
// Everything else is ranked so a title match beats a body match, and a newer
// scratch wins a tie. The last row is always "start a scratch".
export function buildQuickOpenResults(
  notes: Note[],
  query: string,
  now = Date.now(),
): QuickOpenResult[] {
  const trimmed = query.trim();
  const fullQuery = trimmed.toLowerCase();
  const tokens = fullQuery.split(/\s+/).filter((token) => token.length > 0);

  const scratches = notes
    .filter((note) => !isTrashed(note))
    .flatMap((note) => {
      const score = scoreNote(note, tokens, fullQuery);

      return score === null ? [] : [{ note, score }];
    })
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;

      const byTime = getNoteTimestamp(b.note) - getNoteTimestamp(a.note);

      if (byTime !== 0) return byTime;

      return a.note.id.localeCompare(b.note.id);
    })
    .slice(0, quickOpenResultLimit)
    .map(({ note }) => toScratchResult(note, now));

  return [...scratches, newScratchCommand(trimmed)];
}

export function nextQuickOpenIndex(
  current: number,
  count: number,
  delta: number,
): number {
  if (count <= 0) return 0;

  return (current + delta + count) % count;
}

export type QuickOpenKeyAction =
  | { type: 'move'; index: number }
  | { type: 'open' }
  | { type: 'close' }
  | { type: 'none' };

// Arrow keys move the highlight, including wrapping from the new-scratch row
// back to the first result. Return opens the highlight. Escape dismisses.
export function quickOpenKeyAction(
  key: string | undefined,
  index: number,
  count: number,
): QuickOpenKeyAction {
  if (key === 'ArrowUp') {
    return { type: 'move', index: nextQuickOpenIndex(index, count, -1) };
  }

  if (key === 'ArrowDown') {
    return { type: 'move', index: nextQuickOpenIndex(index, count, 1) };
  }

  if (key === 'Escape') return { type: 'close' };
  if (key === 'Enter') return { type: 'open' };

  return { type: 'none' };
}

// Lower is better. null means the scratch does not match.
function scoreNote(
  note: Note,
  tokens: string[],
  fullQuery: string,
): number | null {
  if (tokens.length === 0) return 4;

  const title = getSidebarTitle(note).toLowerCase();
  const body = note.content.toLowerCase();
  const matches = tokens.every(
    (token) => title.includes(token) || body.includes(token),
  );

  if (!matches) return null;
  if (title.startsWith(fullQuery)) return 0;
  if (title.includes(fullQuery)) return 1;
  if (tokens.every((token) => title.includes(token))) return 2;

  return 3;
}

function toScratchResult(note: Note, now: number): QuickOpenScratchResult {
  return {
    kind: 'scratch',
    id: note.id,
    title: getSidebarTitle(note),
    snippet: getNoteSnippet(note),
    location: locationLabels[getNoteCategory(note, now)],
    dateLabel: formatSidebarDateLabel(note),
  };
}

function newScratchCommand(trimmed: string): QuickOpenCommandResult {
  const characters = Array.from(trimmed);
  const content = characters.slice(0, commandContentCharacterLimit).join('');
  const shown =
    characters.length > commandTitleCharacterLimit
      ? `${characters
          .slice(0, commandTitleCharacterLimit - 3)
          .join('')
          .trimEnd()}...`
      : trimmed;

  return {
    kind: 'command',
    id: 'new-scratch',
    title: trimmed.length > 0 ? `New scratch "${shown}"` : 'New Scratch',
    detail:
      trimmed.length > 0
        ? 'Start a scratch with this title'
        : 'Start a blank scratch',
    content,
  };
}

import type { Note } from '../../types/Note';
import type { SidebarGroup, SidebarGroupKey } from './types';

export const sidebarTitleCharacterLimit = 28;

// How many shelved scratches the sidebar previews before deferring to the
// full Shelf view.
export const shelfPreviewLimit = 4;

export function isShelved(note: Note): boolean {
  return typeof note.shelvedAt === 'number' && note.shelvedAt > 0;
}

export function isTrashed(note: Note): boolean {
  return typeof note.trashedAt === 'number' && note.trashedAt > 0;
}

// A scratch lives in exactly one category. Trash wins outright, then the
// Shelf: both are explicit user decisions, so they outrank every timeline
// bucket. A shelved scratch edited today stays on the Shelf rather than also
// appearing under Today.
export function getNoteCategory(note: Note, now = Date.now()): SidebarGroupKey {
  if (isTrashed(note)) return 'trash';
  if (isShelved(note)) return 'shelf';

  const todayStart = startOfDay(now);
  const timestamp = getNoteTimestamp(note);

  if (
    note.content.trim().length === 0 &&
    timestamp < todayStart - dayMs() * 6
  ) {
    return 'forgotten';
  }

  if (timestamp >= todayStart) return 'today';
  if (timestamp >= todayStart - dayMs()) return 'yesterday';
  if (timestamp >= todayStart - dayMs() * 6) return 'past7';

  return 'archive';
}

export function buildSidebarGroups(
  notes: Note[],
  now = Date.now(),
): SidebarGroup[] {
  const buckets: Record<SidebarGroupKey, Note[]> = {
    today: [],
    yesterday: [],
    past7: [],
    shelf: [],
    archive: [],
    forgotten: [],
    trash: [],
  };

  notes.forEach((note) => {
    buckets[getNoteCategory(note, now)].push(note);
  });

  const shelf = sortNotesByShelvedAt(buckets.shelf);
  const trash = sortNotesByTrashedAt(buckets.trash);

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
      key: 'shelf',
      title: 'Shelf',
      notes: shelf,
      count: shelf.length,
      separated: true,
      compact: shelf.length === 0,
      previewLimit: shelfPreviewLimit,
    },
    {
      key: 'archive',
      title: 'Archive',
      notes: buckets.archive,
      count: buckets.archive.length,
      destination: true,
    },
    {
      key: 'forgotten',
      title: 'Forgotten',
      notes: buckets.forgotten,
      count: buckets.forgotten.length,
      destination: true,
    },
    {
      key: 'trash',
      title: 'Trash',
      notes: trash,
      count: trash.length,
      destination: true,
    },
  ];
}

// The sidebar browses only untrashed scratches, and narrows further while
// searching — but the Trash row still has to report its true total, so it is
// counted from the full set rather than the browsable one.
export function buildSidebarGroupsWithTrash(
  browsableNotes: Note[],
  allNotes: Note[],
  now = Date.now(),
): SidebarGroup[] {
  const trashed = sortNotesByTrashedAt(allNotes.filter(isTrashed));

  return buildSidebarGroups(browsableNotes, now).map((group) =>
    group.key === 'trash'
      ? { ...group, notes: trashed, count: trashed.length }
      : group,
  );
}

// Most recently shelved first, so the sidebar preview shows the newest
// decisions. Falls back to edit time for entries with no shelf timestamp.
export function sortNotesByShelvedAt(notes: Note[]): Note[] {
  return [...notes].sort(
    (a, b) =>
      (b.shelvedAt ?? getNoteTimestamp(b)) -
      (a.shelvedAt ?? getNoteTimestamp(a)),
  );
}

// Most recently trashed first, so the newest mistake is easiest to undo.
export function sortNotesByTrashedAt(notes: Note[]): Note[] {
  return [...notes].sort(
    (a, b) =>
      (b.trashedAt ?? getNoteTimestamp(b)) -
      (a.trashedAt ?? getNoteTimestamp(a)),
  );
}

export function sortNotesByTimestamp(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => getNoteTimestamp(b) - getNoteTimestamp(a));
}

export function getNoteTimestamp(note: Note): number {
  return note.updatedAt || note.createdAt || Date.now();
}

export function getSidebarTitle(note: Note): string {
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

export function getCompactSidebarTitle(note: Note): string {
  const title = getSidebarTitle(note);
  const characters = Array.from(title);

  if (characters.length <= sidebarTitleCharacterLimit) return title;

  return `${characters
    .slice(0, sidebarTitleCharacterLimit - 3)
    .join('')
    .trimEnd()}...`;
}

// One-line preview of the body, skipping the line already used as the title.
export function getNoteSnippet(note: Note): string {
  const lines = note.content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const snippet = lines.slice(1).join(' ');

  if (snippet.length === 0) return '';

  const characters = Array.from(snippet);

  if (characters.length <= 90) return snippet;

  return `${characters.slice(0, 87).join('').trimEnd()}...`;
}

export function formatSidebarDateLabel(note: Note): string {
  const timestamp = getNoteTimestamp(note);
  const todayStart = startOfDay(Date.now());
  const yesterdayStart = todayStart - dayMs();
  const pastSevenStart = todayStart - dayMs() * 6;

  if (timestamp >= yesterdayStart) return formatTime(timestamp);
  if (timestamp < pastSevenStart) return shortDateLabel(timestamp);

  return weekdayLabel(timestamp);
}

export function formatMetadata(note: Note): string {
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

export function formatStatus(content: string): string {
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

function shortDateLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const label = `${monthName(date.getMonth())} ${date.getDate()}`;

  if (date.getFullYear() === new Date().getFullYear()) return label;

  return `${label}, '${String(date.getFullYear()).slice(-2)}`;
}

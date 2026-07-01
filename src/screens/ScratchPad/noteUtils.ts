import type { Note } from '../../types/Note';
import type { SidebarGroup, SidebarGroupKey } from './types';

export const sidebarTitleCharacterLimit = 28;

export function buildSidebarGroups(notes: Note[]): SidebarGroup[] {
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

export function formatSidebarDateLabel(note: Note): string {
  const timestamp = getNoteTimestamp(note);
  const todayStart = startOfDay(Date.now());
  const yesterdayStart = todayStart - dayMs();

  if (timestamp >= yesterdayStart) return formatTime(timestamp);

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

import type { Note } from '../src/types/Note';
import {
  buildSidebarGroups,
  buildSidebarGroupsWithTrash,
  formatSidebarDateLabel,
  getNoteCategory,
  shelfPreviewLimit,
} from '../src/screens/ScratchPad/noteUtils';

const now = new Date(2026, 6, 26, 12).getTime();
const eightDaysAgo = new Date(2026, 6, 18, 12).getTime();

function note(id: string, timestamp: number, content = id): Note {
  return {
    id,
    content,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function groupFor(notes: Note[], key: string) {
  return buildSidebarGroups(notes, now).find((group) => group.key === key);
}

describe('sidebar note organization', () => {
  it('archives older scratches instead of shelving them', () => {
    const groups = buildSidebarGroups([note('old', eightDaysAgo)], now);
    const archive = groups.find((group) => group.key === 'archive');
    const shelf = groups.find((group) => group.key === 'shelf');

    expect(archive).toMatchObject({
      title: 'Archive',
      count: 1,
      destination: true,
    });
    expect(archive?.notes.map(({ id }) => id)).toEqual(['old']);
    expect(shelf?.count).toBe(0);
  });

  it('shelves only scratches the user explicitly put there', () => {
    const shelved = { ...note('kept', eightDaysAgo), shelvedAt: now };
    const shelf = groupFor([shelved, note('old', eightDaysAgo)], 'shelf');

    expect(shelf?.notes.map(({ id }) => id)).toEqual(['kept']);
    expect(
      groupFor([shelved, note('old', eightDaysAgo)], 'archive')?.count,
    ).toBe(1);
  });

  it('keeps a shelved scratch on the Shelf even when edited today', () => {
    const shelvedToday = { ...note('kept', now), shelvedAt: eightDaysAgo };

    expect(getNoteCategory(shelvedToday, now)).toBe('shelf');
    expect(groupFor([shelvedToday], 'today')?.count).toBe(0);
    expect(groupFor([shelvedToday], 'shelf')?.count).toBe(1);
  });

  it('orders the Shelf by most recently shelved', () => {
    const older = { ...note('older', now), shelvedAt: now - 5000 };
    const newer = { ...note('newer', now), shelvedAt: now };

    expect(
      groupFor([older, newer], 'shelf')?.notes.map(({ id }) => id),
    ).toEqual(['newer', 'older']);
  });

  it('caps how much of the Shelf the sidebar previews', () => {
    const shelved = Array.from({ length: shelfPreviewLimit + 3 }, (_, index) =>
      Object.assign(note(`kept-${index}`, now), { shelvedAt: now - index }),
    );
    const shelf = groupFor(shelved, 'shelf');

    expect(shelf?.previewLimit).toBe(shelfPreviewLimit);
    expect(shelf?.count).toBe(shelfPreviewLimit + 3);
  });

  it('still ages empty scratches into Forgotten', () => {
    expect(getNoteCategory(note('blank', eightDaysAgo, '   '), now)).toBe(
      'forgotten',
    );
  });

  it('returns a shelved scratch to its timeline category once removed', () => {
    const removed = { ...note('back', now), shelvedAt: null };

    expect(getNoteCategory(removed, now)).toBe('today');
  });

  it('puts every scratch in exactly one category', () => {
    const notes = [
      note('today', now),
      note('yesterday', new Date(2026, 6, 25, 12).getTime()),
      note('week', new Date(2026, 6, 22, 12).getTime()),
      { ...note('kept', now), shelvedAt: now },
      note('old', eightDaysAgo),
      note('blank', eightDaysAgo, ''),
    ];
    const groups = buildSidebarGroups(notes, now);
    const placements = groups.flatMap((group) =>
      group.notes.map(({ id }) => id),
    );

    expect(placements.slice().sort()).toEqual(notes.map(({ id }) => id).sort());
    expect(new Set(placements).size).toBe(notes.length);
  });

  it('keeps trashed scratches out of every other category', () => {
    const trashed = { ...note('gone', now), shelvedAt: now, trashedAt: now };

    expect(getNoteCategory(trashed, now)).toBe('trash');
    expect(groupFor([trashed], 'today')?.count).toBe(0);
    expect(groupFor([trashed], 'shelf')?.count).toBe(0);
    expect(groupFor([trashed], 'trash')?.notes.map(({ id }) => id)).toEqual([
      'gone',
    ]);
  });

  it('returns a restored scratch to its timeline category', () => {
    const restored = { ...note('back', now), trashedAt: null };

    expect(getNoteCategory(restored, now)).toBe('today');
  });

  it('orders the Trash by most recently trashed', () => {
    const older = { ...note('older', now), trashedAt: now - 5000 };
    const newer = { ...note('newer', now), trashedAt: now };

    expect(
      groupFor([older, newer], 'trash')?.notes.map(({ id }) => id),
    ).toEqual(['newer', 'older']);
  });

  it('counts the Trash from the full set, not the browsable one', () => {
    const live = note('live', now);
    const trashed = { ...note('gone', now), trashedAt: now };
    // What the sidebar browses never contains trashed scratches.
    const groups = buildSidebarGroupsWithTrash([live], [live, trashed], now);
    const trash = groups.find((group) => group.key === 'trash');

    expect(trash?.count).toBe(1);
    expect(trash?.notes.map(({ id }) => id)).toEqual(['gone']);
  });

  it('keeps the Trash count whole while a search narrows the sidebar', () => {
    const trashed = [
      { ...note('gone-a', now), trashedAt: now },
      { ...note('gone-b', now), trashedAt: now - 1000 },
    ];
    const live = note('live', now);
    // A search that matches nothing still reports every trashed scratch.
    const groups = buildSidebarGroupsWithTrash([], [live, ...trashed], now);

    expect(groups.find((group) => group.key === 'trash')?.count).toBe(2);
    expect(groups.find((group) => group.key === 'today')?.count).toBe(0);
  });

  it('uses a calendar date once weekday-only labels become ambiguous', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 6, 26, 12));

    expect(formatSidebarDateLabel(note('old', eightDaysAgo))).toBe('Jul 18');
    expect(
      formatSidebarDateLabel(
        note('last-year', new Date(2025, 11, 4, 12).getTime()),
      ),
    ).toBe("Dec 4, '25");

    jest.useRealTimers();
  });
});

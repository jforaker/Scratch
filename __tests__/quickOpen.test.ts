import type { Note } from '../src/types/Note';
import {
  buildQuickOpenResults,
  nextQuickOpenIndex,
  quickOpenResultLimit,
} from '../src/screens/ScratchPad/quickOpen';

const now = new Date(2026, 6, 26, 12).getTime();
const earlier = now - 60_000;

function note(
  id: string,
  timestamp: number,
  content = id,
  extra: Partial<Note> = {},
): Note {
  return {
    id,
    content,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...extra,
  };
}

function ids(query: string, notes: Note[]) {
  return buildQuickOpenResults(notes, query, now)
    .filter((result) => result.kind === 'scratch')
    .map((result) => result.id);
}

describe('Quick Open', () => {
  it('lists recent scratches and offers a blank one when the query is empty', () => {
    const results = buildQuickOpenResults(
      [note('older', earlier, 'Older note'), note('newer', now, 'Newer note')],
      '   ',
      now,
    );

    expect(results.map((result) => result.kind)).toEqual([
      'scratch',
      'scratch',
      'command',
    ]);
    expect(ids(' ', [note('older', earlier), note('newer', now)])).toEqual([
      'newer',
      'older',
    ]);
    expect(results[results.length - 1]).toMatchObject({
      id: 'new-scratch',
      title: 'New Scratch',
      content: '',
    });
  });

  it('ranks a title prefix ahead of a later body mention', () => {
    const notes = [
      note('body', now, 'Remember to buy milk tomorrow'),
      note('title', earlier, 'Milk run\nAfter work'),
    ];

    expect(ids('milk', notes)).toEqual(['title', 'body']);
    expect(buildQuickOpenResults(notes, 'milk', now)[0]).toMatchObject({
      title: 'Milk run',
      snippet: 'After work',
      location: 'Today',
    });
  });

  it('requires every word, ignoring case', () => {
    const notes = [
      note('milk', now, 'Milk'),
      note('both', earlier, 'Pick up bread and milk'),
    ];

    expect(ids('MILK bread', notes)).toEqual(['both']);
  });

  it('keeps a shelved scratch labeled Shelf when it was edited today', () => {
    const shelved = note('kept', now, 'Parked idea', { shelvedAt: earlier });
    const [result] = buildQuickOpenResults([shelved], '', now);

    expect(result).toMatchObject({ id: 'kept', location: 'Shelf' });
  });

  it('leaves trashed scratches out of the palette', () => {
    const notes = [
      note('gone', now, 'Secret milk', { trashedAt: now }),
      note('here', earlier, 'Visible milk'),
    ];

    expect(ids('milk', notes)).toEqual(['here']);
  });

  it('caps matches and still offers to start a scratch from the query', () => {
    const notes = Array.from({ length: quickOpenResultLimit + 3 }, (_, index) =>
      note(`n${index}`, now - index, `Alpha note ${index}`),
    );
    const results = buildQuickOpenResults(notes, 'alpha', now);
    const command = results[results.length - 1];

    expect(results.filter((result) => result.kind === 'scratch')).toHaveLength(
      quickOpenResultLimit,
    );
    expect(command).toMatchObject({
      kind: 'command',
      title: 'New scratch "alpha"',
      detail: 'Start a scratch with this title',
      content: 'alpha',
    });
  });

  it('shortens a long query in the command title and keeps it as the seed', () => {
    const query = 'a'.repeat(50);
    const [command] = buildQuickOpenResults([], query, now).slice(-1);

    expect(command).toMatchObject({
      title: `New scratch "${'a'.repeat(39)}..."`,
      content: query,
    });
  });

  it('moves the highlight with wraparound', () => {
    expect(nextQuickOpenIndex(0, 4, -1)).toBe(3);
    expect(nextQuickOpenIndex(3, 4, 1)).toBe(0);
    expect(nextQuickOpenIndex(0, 0, 1)).toBe(0);
  });
});

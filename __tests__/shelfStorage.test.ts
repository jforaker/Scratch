import { NativeModules } from 'react-native';
import {
  createNote,
  deleteNote,
  loadAllNotes,
  setNoteShelved,
  setNoteTrashed,
} from '../src/services/storage';

const native = NativeModules.ScratchPadStorage;

async function seed(
  entries: Record<string, unknown>[],
  contents: Record<string, string> = {},
) {
  await native.writeIndex(JSON.stringify({ version: 1, notes: entries }));
  await Promise.all(
    entries.map((entry) =>
      native.writeNote(entry.id as string, contents[entry.id as string] ?? ''),
    ),
  );
}

describe('shelf persistence', () => {
  it('leaves scratches with no shelf timestamp off the Shelf', async () => {
    await seed([{ id: 'a', createdAt: 1, updatedAt: 2 }]);

    const [note] = await loadAllNotes();

    expect(note.shelvedAt).toBeNull();
  });

  it('migrates a legacy savedForLaterAt flag onto shelvedAt', async () => {
    await seed([
      { id: 'a', createdAt: 1, updatedAt: 2, savedForLaterAt: 1750000000000 },
    ]);

    const [note] = await loadAllNotes();

    expect(note.shelvedAt).toBe(1750000000000);
  });

  it('accepts an ISO shelf timestamp and normalizes junk to null', async () => {
    await seed([
      {
        id: 'a',
        createdAt: 1,
        updatedAt: 2,
        shelvedAt: '2026-07-26T12:00:00Z',
      },
      { id: 'b', createdAt: 1, updatedAt: 2, shelvedAt: 'not a date' },
      { id: 'c', createdAt: 1, updatedAt: 2, shelvedAt: 0 },
    ]);

    const notes = await loadAllNotes();
    const byId = Object.fromEntries(notes.map((note) => [note.id, note]));

    expect(byId.a.shelvedAt).toBe(Date.parse('2026-07-26T12:00:00Z'));
    expect(byId.b.shelvedAt).toBeNull();
    expect(byId.c.shelvedAt).toBeNull();
  });

  it('persists shelving and unshelving without touching note content', async () => {
    await seed([{ id: 'a', createdAt: 1, updatedAt: 2 }], { a: '# keep me' });

    await setNoteShelved('a', 1750000000000);
    const [shelved] = await loadAllNotes();

    expect(shelved.shelvedAt).toBe(1750000000000);
    expect(shelved.content).toBe('# keep me');

    await setNoteShelved('a', null);
    const [unshelved] = await loadAllNotes();

    expect(unshelved.shelvedAt).toBeNull();
    expect(unshelved.content).toBe('# keep me');
  });

  it('keeps the markdown file when a scratch is moved to Trash', async () => {
    await seed([{ id: 'a', createdAt: 1, updatedAt: 2 }], { a: '# keep me' });

    await setNoteTrashed('a', 1750000000000);
    const [trashed] = await loadAllNotes();

    expect(trashed.trashedAt).toBe(1750000000000);
    expect(trashed.content).toBe('# keep me');

    await setNoteTrashed('a', null);
    const [restored] = await loadAllNotes();

    expect(restored.trashedAt).toBeNull();
    expect(restored.content).toBe('# keep me');
  });

  it('takes a scratch off the Shelf when it is trashed', async () => {
    await seed([
      { id: 'a', createdAt: 1, updatedAt: 2, shelvedAt: 1750000000000 },
    ]);

    await setNoteTrashed('a', 1750000000001);
    const [note] = await loadAllNotes();

    expect(note.shelvedAt).toBeNull();
    expect(note.trashedAt).toBe(1750000000001);
  });

  it('drops the scratch entirely on a permanent delete', async () => {
    await seed([{ id: 'a', createdAt: 1, updatedAt: 2 }], { a: 'bye' });

    await deleteNote('a');

    expect(await loadAllNotes()).toEqual([]);
  });

  it('stores optional starting text on a new scratch', async () => {
    await native.writeIndex(JSON.stringify({ version: 1, notes: [] }));

    const created = await createNote('Grocery list');
    const [loaded] = await loadAllNotes();

    expect(loaded.id).toBe(created.id);
    expect(loaded.content).toBe('Grocery list');
  });

  it('rewrites the index so the migration does not run twice', async () => {
    await seed([
      { id: 'a', createdAt: 1, updatedAt: 2, savedForLaterAt: 1750000000000 },
    ]);

    await setNoteShelved('a', 1750000000000);
    const stored = JSON.parse(await native.readIndex());

    expect(stored.notes[0]).not.toHaveProperty('savedForLaterAt');
    expect(stored.notes[0].shelvedAt).toBe(1750000000000);
  });
});

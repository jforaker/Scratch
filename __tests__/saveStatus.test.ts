import { expectTypeOf, vi } from 'vitest';
import { NoteSaveQueue } from '../src/services/noteSaveQueue';
import {
  applySaveActivity,
  createSaveStatusModel,
  deriveSaveStatusLabel,
  formatSaveStatusLabel,
  formatSavedAgo,
  type SaveStatusLabel,
  type SaveStatusModel,
  type SavedAgoLabel,
} from '../src/screens/ScratchPad/saveStatus';

const debounceMs = 350;
const noteId = 'note-1';

function trackedQueue(
  persist: (save: {
    noteId: string;
    content: string;
    updatedAt: number;
  }) => Promise<void>,
) {
  let model = createSaveStatusModel();
  const labels: string[] = [];
  const queue = new NoteSaveQueue({
    debounceMs,
    persist,
    onActivity: (event) => {
      model = applySaveActivity(model, event);
      labels.push(labelOf(model));
    },
  });

  return {
    queue,
    labels,
    label: (id = noteId, now = 10_000, fallbackSavedAt: number | null = null) =>
      deriveSaveStatusLabel(model, id, fallbackSavedAt, now),
  };
}

function labelOf(
  model: SaveStatusModel,
  id = noteId,
  now = 10_000,
  fallbackSavedAt: number | null = null,
) {
  return deriveSaveStatusLabel(model, id, fallbackSavedAt, now);
}

describe('save status', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stays unsaved through rapid typing until the debounce flushes', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const { queue, labels, label } = trackedQueue(persist);

    queue.schedule(noteId, 'a', 1);
    queue.schedule(noteId, 'ab', 2);
    queue.schedule(noteId, 'abc', 3);

    expect(label()).toBe('Unsaved');
    expect(labels).toEqual(['Unsaved', 'Unsaved', 'Unsaved']);
    expect(persist).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(debounceMs - 1);

    expect(persist).not.toHaveBeenCalled();
    expect(label()).toBe('Unsaved');
  });

  it('moves from unsaved to saving to saved after the debounce', async () => {
    let finishSave: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      finishSave = resolve;
    });
    const persist = vi.fn().mockReturnValue(gate);
    const { queue, labels, label } = trackedQueue(persist);
    const savedAt = 1_700_000_000_000;

    queue.schedule(noteId, 'hello', savedAt);
    vi.advanceTimersByTime(debounceMs);
    await Promise.resolve();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(label(noteId, savedAt)).toBe('Saving...');

    finishSave();
    await gate;
    await Promise.resolve();

    expect(labels).toEqual(['Unsaved', 'Saving...', 'Saved just now']);
    expect(label(noteId, savedAt + 1_000)).toBe('Saved just now');
  });

  it('shows save failed when persistence rejects', async () => {
    const persist = vi.fn().mockRejectedValue(new Error('disk full'));
    const onError = vi.fn();
    let model = createSaveStatusModel();
    const queue = new NoteSaveQueue({
      debounceMs,
      persist,
      onError,
      onActivity: (event) => {
        model = applySaveActivity(model, event);
      },
    });

    queue.schedule(noteId, 'draft', 50);
    await vi.advanceTimersByTimeAsync(debounceMs);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(labelOf(model)).toBe('Save failed');
  });

  it('recovers from a failed save on the next successful edit', async () => {
    const persist = vi
      .fn()
      .mockRejectedValueOnce(new Error('disk full'))
      .mockResolvedValue(undefined);
    const { queue, label } = trackedQueue(persist);
    const savedAt = 5_000;

    queue.schedule(noteId, 'first', 1);
    await vi.advanceTimersByTimeAsync(debounceMs);
    expect(label(noteId, savedAt)).toBe('Save failed');

    queue.schedule(noteId, 'second', savedAt);
    expect(label(noteId, savedAt)).toBe('Unsaved');

    await vi.advanceTimersByTimeAsync(debounceMs);

    expect(label(noteId, savedAt + 1_000)).toBe('Saved just now');
    expect(persist).toHaveBeenLastCalledWith({
      noteId,
      content: 'second',
      updatedAt: savedAt,
    });
  });

  it('does not flash saved while a newer edit is still pending', async () => {
    let finishFirstSave: () => void = () => {};
    const firstSave = new Promise<void>((resolve) => {
      finishFirstSave = resolve;
    });
    const persist = vi
      .fn()
      .mockReturnValueOnce(firstSave)
      .mockResolvedValue(undefined);
    const { queue, label } = trackedQueue(persist);
    const savedAt = 8_000;

    queue.schedule(noteId, 'first', 1);
    const firstFlush = queue.flush(noteId);
    expect(label()).toBe('Saving...');

    queue.schedule(noteId, 'second', savedAt);
    expect(label(noteId, savedAt)).toBe('Unsaved');

    finishFirstSave();
    await firstFlush;

    expect(label(noteId, savedAt)).toBe('Unsaved');
    expect(persist).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(debounceMs);

    expect(persist).toHaveBeenCalledTimes(2);
    expect(label(noteId, savedAt)).toBe('Saved just now');
    expect(persist).toHaveBeenLastCalledWith({
      noteId,
      content: 'second',
      updatedAt: savedAt,
    });
  });

  it('keeps each scratch on its own status', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const { queue, label } = trackedQueue(persist);
    const now = 20_000;

    queue.schedule('note-a', 'a', now);
    queue.schedule('note-b', 'b', now - 5 * 60_000);
    await vi.advanceTimersByTimeAsync(debounceMs);

    expect(label('note-a', now)).toBe('Saved just now');
    expect(label('note-b', now)).toBe('Saved 5 min ago');
    expect(label('note-c', now, now - 2 * 60 * 60_000)).toBe('Saved 2 hr ago');
  });

  it('describes an untouched scratch from its last saved time', () => {
    const now = 1_700_000_000_000;
    const model = createSaveStatusModel();

    expect(deriveSaveStatusLabel(model, null, now, now)).toBe('');
    expect(deriveSaveStatusLabel(model, noteId, now - 30_000, now)).toBe(
      'Saved just now',
    );
    expect(deriveSaveStatusLabel(model, noteId, now - 60_000, now)).toBe(
      'Saved 1 min ago',
    );
    expect(deriveSaveStatusLabel(model, noteId, now - 5 * 60_000, now)).toBe(
      'Saved 5 min ago',
    );
    expect(
      deriveSaveStatusLabel(model, noteId, now - 2 * 60 * 60_000, now),
    ).toBe('Saved 2 hr ago');
    expect(
      deriveSaveStatusLabel(model, noteId, now - 26 * 60 * 60_000, now),
    ).toBe('Saved 1 day ago');
    expect(
      deriveSaveStatusLabel(model, noteId, now - 3 * 24 * 60 * 60_000, now),
    ).toBe('Saved 3 days ago');
  });

  it('drops a pending edit when the save is cancelled', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const savedAt = 4_000;
    const { queue, label } = trackedQueue(persist);

    queue.schedule(noteId, 'draft', savedAt + 10);
    expect(label(noteId, savedAt, savedAt)).toBe('Unsaved');

    await queue.cancel(noteId);

    expect(persist).not.toHaveBeenCalled();
    expect(label(noteId, savedAt, savedAt)).toBe('Saved just now');
  });
});

describe('save status copy', () => {
  const now = 1_700_000_000_000;

  it('types formatter results as string-literal unions', () => {
    expectTypeOf(formatSavedAgo).returns.toEqualTypeOf<SavedAgoLabel>();
    expectTypeOf(
      formatSaveStatusLabel,
    ).returns.toEqualTypeOf<SaveStatusLabel>();
    expectTypeOf(
      deriveSaveStatusLabel,
    ).returns.toEqualTypeOf<SaveStatusLabel>();
    expectTypeOf<SavedAgoLabel>().not.toEqualTypeOf<string>();
    expectTypeOf<SaveStatusLabel>().not.toEqualTypeOf<string>();
    expectTypeOf<'Saved just now'>().toMatchTypeOf<SavedAgoLabel>();
    expectTypeOf<`Saved ${number} min ago`>().toMatchTypeOf<SavedAgoLabel>();
    expectTypeOf<`Saved ${number} hr ago`>().toMatchTypeOf<SavedAgoLabel>();
    expectTypeOf<'Saved 1 day ago'>().toMatchTypeOf<SavedAgoLabel>();
    expectTypeOf<`Saved ${number} days ago`>().toMatchTypeOf<SavedAgoLabel>();
    expectTypeOf<'Unsaved'>().toMatchTypeOf<SaveStatusLabel>();
    expectTypeOf<'Saving...'>().toMatchTypeOf<SaveStatusLabel>();
    expectTypeOf<'Save failed'>().toMatchTypeOf<SaveStatusLabel>();
  });

  it('formats each saved-ago boundary', () => {
    expect(formatSavedAgo(now + 5_000, now)).toBe('Saved just now');
    expect(formatSavedAgo(now, now)).toBe('Saved just now');
    expect(formatSavedAgo(now, now + 59_999)).toBe('Saved just now');
    expect(formatSavedAgo(now, now + 60_000)).toBe('Saved 1 min ago');
    expect(formatSavedAgo(now, now + 2 * 60_000)).toBe('Saved 2 min ago');
    expect(formatSavedAgo(now, now + 59 * 60_000)).toBe('Saved 59 min ago');
    expect(formatSavedAgo(now, now + 60 * 60_000)).toBe('Saved 1 hr ago');
    expect(formatSavedAgo(now, now + 2 * 60 * 60_000)).toBe('Saved 2 hr ago');
    expect(formatSavedAgo(now, now + 23 * 60 * 60_000)).toBe('Saved 23 hr ago');
    expect(formatSavedAgo(now, now + 24 * 60 * 60_000)).toBe('Saved 1 day ago');
    expect(formatSavedAgo(now, now + 3 * 24 * 60 * 60_000)).toBe(
      'Saved 3 days ago',
    );
  });

  it('formats each save phase', () => {
    expect(formatSaveStatusLabel('pending', now, now)).toBe('Unsaved');
    expect(formatSaveStatusLabel('saving', now, now)).toBe('Saving...');
    expect(formatSaveStatusLabel('failed', now, now)).toBe('Save failed');
    expect(formatSaveStatusLabel('idle', null, now)).toBe('');
    expect(formatSaveStatusLabel('saved', null, now)).toBe('');
    expect(formatSaveStatusLabel('idle', now, now + 5 * 60_000)).toBe(
      'Saved 5 min ago',
    );
    expect(formatSaveStatusLabel('saved', now, now)).toBe('Saved just now');
  });
});

import { NoteSaveQueue } from '../src/services/noteSaveQueue';

describe('NoteSaveQueue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('coalesces rapid edits into the latest save', async () => {
    const persist = jest.fn().mockResolvedValue(undefined);
    const onCommit = jest.fn();
    const queue = new NoteSaveQueue({
      debounceMs: 300,
      persist,
      onCommit,
    });

    queue.schedule('note-1', 'a', 1);
    queue.schedule('note-1', 'ab', 2);
    queue.schedule('note-1', 'abc', 3);

    await jest.advanceTimersByTimeAsync(300);

    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith({
      noteId: 'note-1',
      content: 'abc',
      updatedAt: 3,
    });
    expect(onCommit).toHaveBeenCalledWith({
      noteId: 'note-1',
      content: 'abc',
      updatedAt: 3,
    });
  });

  it('flushes immediately when navigation needs the outgoing note', async () => {
    const persist = jest.fn().mockResolvedValue(undefined);
    const queue = new NoteSaveQueue({ persist });

    queue.schedule('note-1', 'draft', 10);
    await queue.flush('note-1');

    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith({
      noteId: 'note-1',
      content: 'draft',
      updatedAt: 10,
    });
  });

  it('does not publish stale metadata from an older in-flight save', async () => {
    let finishFirstSave: () => void = () => {};
    const firstSave = new Promise<void>((resolve) => {
      finishFirstSave = resolve;
    });
    const persist = jest
      .fn()
      .mockReturnValueOnce(firstSave)
      .mockResolvedValue(undefined);
    const onCommit = jest.fn();
    const queue = new NoteSaveQueue({ persist, onCommit });

    queue.schedule('note-1', 'first', 1);
    const firstFlush = queue.flush('note-1');
    queue.schedule('note-1', 'second', 2);
    const secondFlush = queue.flush('note-1');

    finishFirstSave();
    await firstFlush;
    await secondFlush;

    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith({
      noteId: 'note-1',
      content: 'second',
      updatedAt: 2,
    });
  });

  it('serializes saves across notes so index updates cannot race', async () => {
    let finishFirstSave: () => void = () => {};
    const firstSave = new Promise<void>((resolve) => {
      finishFirstSave = resolve;
    });
    const persist = jest
      .fn()
      .mockReturnValueOnce(firstSave)
      .mockResolvedValue(undefined);
    const queue = new NoteSaveQueue({ persist });

    queue.schedule('note-1', 'first', 1);
    const firstFlush = queue.flush('note-1');
    queue.schedule('note-2', 'second', 2);
    const secondFlush = queue.flush('note-2');

    await Promise.resolve();
    expect(persist).toHaveBeenCalledTimes(1);

    finishFirstSave();
    await firstFlush;
    await secondFlush;

    expect(persist).toHaveBeenCalledTimes(2);
    expect(persist.mock.calls[1][0]).toMatchObject({ noteId: 'note-2' });
  });
});

export interface PendingNoteSave {
  content: string;
  updatedAt: number;
}

interface QueuedNoteSave extends PendingNoteSave {
  noteId: string;
  revision: number;
}

export type NoteSaveActivity =
  | { type: 'pending'; noteId: string }
  | { type: 'saving'; noteId: string }
  | { type: 'committed'; noteId: string; updatedAt: number }
  | { type: 'failed'; noteId: string }
  | { type: 'skipped'; noteId: string }
  | { type: 'cleared'; noteId: string };

interface NoteSaveQueueOptions {
  debounceMs?: number;
  persist: (save: PendingNoteSave & { noteId: string }) => Promise<void>;
  onCommit?: (save: PendingNoteSave & { noteId: string }) => void;
  onError?: (
    error: unknown,
    save: PendingNoteSave & { noteId: string },
  ) => void;
  onActivity?: (event: NoteSaveActivity) => void;
}

const defaultDebounceMs = 350;

/**
 * Coalesces editor changes and serializes all writes that touch the shared
 * note index.
 *
 * A revision guard prevents an older in-flight write from publishing stale
 * metadata after a newer edit has already been queued.
 */
export class NoteSaveQueue {
  private readonly debounceMs: number;
  private readonly persist: NoteSaveQueueOptions['persist'];
  private readonly onCommit?: NoteSaveQueueOptions['onCommit'];
  private readonly onError?: NoteSaveQueueOptions['onError'];
  private readonly onActivity?: NoteSaveQueueOptions['onActivity'];
  private readonly pending = new Map<string, QueuedNoteSave>();
  private readonly tails = new Map<string, Promise<void>>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly revisions = new Map<string, number>();
  private tail: Promise<void> = Promise.resolve();

  constructor({
    debounceMs = defaultDebounceMs,
    persist,
    onCommit,
    onError,
    onActivity,
  }: NoteSaveQueueOptions) {
    this.debounceMs = debounceMs;
    this.persist = persist;
    this.onCommit = onCommit;
    this.onError = onError;
    this.onActivity = onActivity;
  }

  schedule(noteId: string, content: string, updatedAt = Date.now()): void {
    const revision = (this.revisions.get(noteId) ?? 0) + 1;
    this.revisions.set(noteId, revision);
    this.pending.set(noteId, { noteId, content, updatedAt, revision });
    this.clearTimer(noteId);
    this.onActivity?.({ type: 'pending', noteId });
    this.timers.set(
      noteId,
      setTimeout(() => {
        this.timers.delete(noteId);
        this.flush(noteId);
      }, this.debounceMs),
    );
  }

  flush(noteId: string): Promise<void> {
    const pendingSave = this.pending.get(noteId);

    if (pendingSave) {
      this.pending.delete(noteId);
      this.clearTimer(noteId);
      return this.enqueue(pendingSave);
    }

    return this.tails.get(noteId) ?? Promise.resolve();
  }

  async flushAll(): Promise<void> {
    [...this.pending.keys()].forEach((noteId) => this.flush(noteId));
    await this.tail;
  }

  async cancel(noteId: string): Promise<void> {
    this.revisions.set(noteId, (this.revisions.get(noteId) ?? 0) + 1);
    const hadPending = this.pending.delete(noteId);
    this.clearTimer(noteId);
    if (hadPending) {
      this.onActivity?.({ type: 'cleared', noteId });
    }
    await (this.tails.get(noteId) ?? Promise.resolve());
  }

  private enqueue(save: QueuedNoteSave): Promise<void> {
    // Emit before yielding so a keystroke that lands during the write is
    // recorded after this save, and rapid typing cannot flash "Saving".
    this.onActivity?.({ type: 'saving', noteId: save.noteId });

    const next = this.tail
      .then(async () => {
        const publicSave = {
          noteId: save.noteId,
          content: save.content,
          updatedAt: save.updatedAt,
        };

        try {
          await this.persist(publicSave);

          if (this.revisions.get(save.noteId) === save.revision) {
            this.onCommit?.(publicSave);
            this.onActivity?.({
              type: 'committed',
              noteId: save.noteId,
              updatedAt: save.updatedAt,
            });
          } else {
            this.onActivity?.({ type: 'skipped', noteId: save.noteId });
          }
        } catch (error) {
          this.onError?.(error, publicSave);
          this.onActivity?.({ type: 'failed', noteId: save.noteId });
        }
      })
      .finally(() => {
        if (this.tails.get(save.noteId) === next) {
          this.tails.delete(save.noteId);
        }
      });

    this.tail = next;
    this.tails.set(save.noteId, next);
    return next;
  }

  private clearTimer(noteId: string): void {
    const timer = this.timers.get(noteId);

    if (timer) {
      clearTimeout(timer);
      this.timers.delete(noteId);
    }
  }
}

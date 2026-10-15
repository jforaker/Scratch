import type { NoteSaveActivity } from '../../services/noteSaveQueue';

export type SavePhase = 'idle' | 'pending' | 'saving' | 'saved' | 'failed';

interface NoteSaveTrack {
  pending: boolean;
  inFlight: number;
  savedAt: number | null;
  failed: boolean;
}

export interface SaveStatusModel {
  notes: Record<string, NoteSaveTrack>;
}

const emptyTrack: NoteSaveTrack = {
  pending: false,
  inFlight: 0,
  savedAt: null,
  failed: false,
};

const justNowMs = 60_000;
const minuteMs = 60_000;
const hourMs = 60 * minuteMs;
const dayMs = 24 * hourMs;

export type SavedAgoLabel =
  | 'Saved just now'
  | 'Saved 1 min ago'
  | `Saved ${number} min ago`
  | 'Saved 1 hr ago'
  | `Saved ${number} hr ago`
  | 'Saved 1 day ago'
  | `Saved ${number} days ago`;

export type SaveStatusLabel =
  '' | 'Unsaved' | 'Saving...' | 'Save failed' | SavedAgoLabel;

export function createSaveStatusModel(): SaveStatusModel {
  return { notes: {} };
}

export function applySaveActivity(
  model: SaveStatusModel,
  event: NoteSaveActivity,
): SaveStatusModel {
  const current = model.notes[event.noteId] ?? emptyTrack;

  return {
    notes: {
      ...model.notes,
      [event.noteId]: reduceTrack(current, event),
    },
  };
}

export function deriveSaveStatusLabel(
  model: SaveStatusModel,
  noteId: string | null,
  fallbackSavedAt: number | null,
  now: number,
): SaveStatusLabel {
  if (!noteId) return '';

  const track = model.notes[noteId];
  const phase = resolveSavePhase(track);
  const savedAt = track?.savedAt ?? fallbackSavedAt;

  return formatSaveStatusLabel(phase, savedAt, now);
}

export function formatSavedAgo(savedAt: number, now: number): SavedAgoLabel {
  const elapsed = Math.max(0, now - savedAt);

  if (elapsed < justNowMs) return 'Saved just now';

  const minutes = Math.floor(elapsed / minuteMs);
  if (minutes < 60) {
    return minutes === 1 ? 'Saved 1 min ago' : `Saved ${minutes} min ago`;
  }

  const hours = Math.floor(elapsed / hourMs);
  if (hours < 24) {
    return hours === 1 ? 'Saved 1 hr ago' : `Saved ${hours} hr ago`;
  }

  const days = Math.floor(elapsed / dayMs);
  return days === 1 ? 'Saved 1 day ago' : `Saved ${days} days ago`;
}

function resolveSavePhase(track: NoteSaveTrack | undefined): SavePhase {
  if (!track) return 'idle';
  // A newer keystroke wins over an in-flight write of older text so the
  // status stays on Unsaved while the debounce is still collecting edits.
  if (track.pending) return 'pending';
  if (track.inFlight > 0) return 'saving';
  if (track.failed) return 'failed';
  if (track.savedAt != null) return 'saved';
  return 'idle';
}

export function formatSaveStatusLabel(
  phase: SavePhase,
  savedAt: number | null,
  now: number,
): SaveStatusLabel {
  switch (phase) {
    case 'pending':
      return 'Unsaved';
    case 'saving':
      return 'Saving...';
    case 'failed':
      return 'Save failed';
    case 'saved':
    case 'idle':
      return savedAt == null ? '' : formatSavedAgo(savedAt, now);
  }
}

function reduceTrack(
  current: NoteSaveTrack,
  event: NoteSaveActivity,
): NoteSaveTrack {
  switch (event.type) {
    case 'pending':
      return { ...current, pending: true, failed: false };
    case 'saving':
      return {
        ...current,
        pending: false,
        inFlight: current.inFlight + 1,
      };
    case 'committed':
      return {
        ...current,
        inFlight: Math.max(0, current.inFlight - 1),
        savedAt: event.updatedAt,
        failed: false,
      };
    case 'failed': {
      const inFlight = Math.max(0, current.inFlight - 1);
      const stillBusy = current.pending || inFlight > 0;

      return {
        ...current,
        inFlight,
        failed: stillBusy ? current.failed : true,
      };
    }
    case 'skipped':
      return {
        ...current,
        inFlight: Math.max(0, current.inFlight - 1),
      };
    case 'cleared':
      return { ...current, pending: false };
  }
}

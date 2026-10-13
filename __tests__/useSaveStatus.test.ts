import React, { act } from 'react';
import TestRenderer from 'react-test-renderer';
import { vi } from 'vitest';
import {
  saveStatusTickMs,
  useSaveStatus,
} from '../src/screens/ScratchPad/hooks/useSaveStatus';

const noteId = 'note-1';

describe('useSaveStatus', () => {
  let renders = 0;
  let label = '';
  let onActivity: ReturnType<typeof useSaveStatus>['onActivity'] = () => {};

  function Probe({
    id,
    savedAt,
  }: {
    id: string | null;
    savedAt: number | null;
  }) {
    renders += 1;
    const status = useSaveStatus(id, savedAt);
    label = status.label;
    onActivity = status.onActivity;
    return null;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    renders = 0;
    label = '';
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function mount(id: string | null, savedAt: number | null) {
    await act(async () => {
      TestRenderer.create(React.createElement(Probe, { id, savedAt }));
    });
  }

  it('does not re-render on ticks that leave the label unchanged', async () => {
    const now = 1_700_000_000_000;
    vi.setSystemTime(now);

    await mount(noteId, now);

    expect(label).toBe('Saved just now');
    const afterMount = renders;

    await act(async () => {
      await vi.advanceTimersByTimeAsync(saveStatusTickMs * 3);
    });

    expect(label).toBe('Saved just now');
    expect(renders).toBe(afterMount);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(saveStatusTickMs);
    });

    expect(label).toBe('Saved 1 min ago');
    expect(renders).toBe(afterMount + 1);
  });

  it('does not re-render while rapid edits stay on Unsaved', async () => {
    vi.setSystemTime(1_700_000_000_000);
    await mount(noteId, null);

    expect(label).toBe('');
    const afterMount = renders;

    await act(async () => {
      onActivity({ type: 'pending', noteId });
    });

    expect(label).toBe('Unsaved');
    const afterUnsaved = renders;
    expect(afterUnsaved).toBe(afterMount + 1);

    await act(async () => {
      onActivity({ type: 'pending', noteId });
      onActivity({ type: 'pending', noteId });
    });

    expect(label).toBe('Unsaved');
    expect(renders).toBe(afterUnsaved);
  });

  it('does not re-render when another in-flight save keeps Saving...', async () => {
    vi.setSystemTime(1_700_000_000_000);
    await mount(noteId, null);

    await act(async () => {
      onActivity({ type: 'pending', noteId });
    });
    await act(async () => {
      onActivity({ type: 'saving', noteId });
    });

    expect(label).toBe('Saving...');
    const afterSaving = renders;

    await act(async () => {
      onActivity({ type: 'saving', noteId });
    });

    expect(label).toBe('Saving...');
    expect(renders).toBe(afterSaving);
  });
});

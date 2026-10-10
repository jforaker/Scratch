import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NoteSaveActivity } from '../../../services/noteSaveQueue';
import {
  applySaveActivity,
  createSaveStatusModel,
  deriveSaveStatusLabel,
  type SaveStatusModel,
} from '../saveStatus';

const relativeTimeTickMs = 15_000;

export function useSaveStatus(
  noteId: string | null,
  fallbackSavedAt: number | null,
) {
  const modelRef = useRef<SaveStatusModel>(createSaveStatusModel());
  const noteIdRef = useRef(noteId);
  const fallbackRef = useRef(fallbackSavedAt);
  const labelRef = useRef('');
  const [revision, setRevision] = useState(0);

  noteIdRef.current = noteId;
  fallbackRef.current = fallbackSavedAt;

  const label = useMemo(
    () =>
      deriveSaveStatusLabel(
        modelRef.current,
        noteId,
        fallbackSavedAt,
        Date.now(),
      ),
    [fallbackSavedAt, noteId, revision],
  );
  labelRef.current = label;

  const onActivity = useCallback((event: NoteSaveActivity) => {
    modelRef.current = applySaveActivity(modelRef.current, event);
    const next = deriveSaveStatusLabel(
      modelRef.current,
      noteIdRef.current,
      fallbackRef.current,
      Date.now(),
    );

    if (next === labelRef.current) return;

    setRevision((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!label.startsWith('Saved')) return undefined;

    const timer = setInterval(() => {
      const next = deriveSaveStatusLabel(
        modelRef.current,
        noteIdRef.current,
        fallbackRef.current,
        Date.now(),
      );

      if (next === labelRef.current) return;

      setRevision((current) => current + 1);
    }, relativeTimeTickMs);

    return () => clearInterval(timer);
  }, [label]);

  return { label, onActivity };
}

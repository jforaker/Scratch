import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createMarginSlipId,
  liftSlip,
  removeSlip,
  type MarginSlip,
} from '../../../services/margin';
import {
  loadMarginSlips,
  saveMarginSlips,
} from '../../../services/marginStorage';

// Debounce window for "is this slip still on the page?". Typing itself does
// not scan the note; the check runs once the pause lands.
export const marginPageCheckDelayMs = 250;

// While `active` is false the value is ignored, so an empty margin adds no
// timer to the typing path. Turning active on settles immediately; further
// changes wait for `delayMs` of quiet.
export function useDebouncedValue<T>(
  value: T,
  delayMs: number,
  active: boolean,
): T {
  const [settled, setSettled] = useState(value);
  const wasActive = useRef(false);

  useEffect(() => {
    if (!active) {
      wasActive.current = false;
      return undefined;
    }

    if (!wasActive.current) {
      wasActive.current = true;
      setSettled((current) => (Object.is(current, value) ? current : value));
      return undefined;
    }

    const timer = setTimeout(() => setSettled(value), delayMs);

    return () => clearTimeout(timer);
  }, [active, delayMs, value]);

  return settled;
}

export function useScratchMargin(noteId: string | null) {
  const [slips, setSlips] = useState<MarginSlip[]>([]);
  const [ready, setReady] = useState(false);
  const slipsRef = useRef<MarginSlip[]>([]);
  const readyRef = useRef(false);

  slipsRef.current = slips;
  readyRef.current = ready;

  useEffect(() => {
    if (!noteId) {
      setSlips([]);
      setReady(false);
      return undefined;
    }

    let cancelled = false;
    setReady(false);

    loadMarginSlips(noteId).then((loaded) => {
      if (cancelled) return;

      setSlips(loaded);
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [noteId]);

  const lift = useCallback(
    (rawText: string) => {
      if (!noteId || !readyRef.current) return;

      const next = liftSlip(
        slipsRef.current,
        rawText,
        Date.now(),
        createMarginSlipId,
      );

      if (next === slipsRef.current) return;

      slipsRef.current = next;
      setSlips(next);
      void saveMarginSlips(noteId, next).catch((error) => {
        console.error(`Could not save margin for scratch ${noteId}`, error);
      });
    },
    [noteId],
  );

  const remove = useCallback(
    (id: string) => {
      if (!noteId || !readyRef.current) return;

      const next = removeSlip(slipsRef.current, id);

      if (next === slipsRef.current) return;

      slipsRef.current = next;
      setSlips(next);
      void saveMarginSlips(noteId, next).catch((error) => {
        console.error(`Could not save margin for scratch ${noteId}`, error);
      });
    },
    [noteId],
  );

  return { slips, ready, lift, remove };
}

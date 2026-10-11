import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseMarginSlips, type MarginSlip } from './margin';

// One key per scratch, so opening a note reads only its own margin.
function marginKey(noteId: string): string {
  return `scratch.margin.${noteId}`;
}

// Writes for one scratch share a tail so a fast second lift cannot land
// before the first and then be overwritten by it.
const writes = new Map<string, Promise<void>>();

export async function loadMarginSlips(noteId: string): Promise<MarginSlip[]> {
  try {
    const raw = await AsyncStorage.getItem(marginKey(noteId));

    return parseMarginSlips(raw);
  } catch {
    return [];
  }
}

export function saveMarginSlips(
  noteId: string,
  slips: MarginSlip[],
): Promise<void> {
  const previous = writes.get(noteId) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(() => writeMarginSlips(noteId, slips));
  const tracked = next.finally(() => {
    if (writes.get(noteId) === tracked) writes.delete(noteId);
  });

  writes.set(noteId, tracked);

  return next;
}

async function writeMarginSlips(
  noteId: string,
  slips: MarginSlip[],
): Promise<void> {
  const key = marginKey(noteId);

  if (slips.length === 0) {
    await AsyncStorage.removeItem(key);
    return;
  }

  await AsyncStorage.setItem(key, JSON.stringify(slips));
}

export async function clearMarginSlips(noteId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(marginKey(noteId));
  } catch {
    // The scratch can already be gone. An orphaned margin key is harmless.
  }
}

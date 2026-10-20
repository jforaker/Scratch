import { vi } from 'vitest';
import { NativeModules } from 'react-native';

// Existing tests call Jest's timer and mock helpers. Vitest's `vi` implements
// the same methods; `vi.mock` still has to be written as `vi.mock` to hoist.
(globalThis as unknown as { jest: typeof vi }).jest = vi;
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const store = {
  index: null as string | null,
  notes: new Map<string, string>(),
};

NativeModules.ScratchPadStorage = {
  readIndex: async () => store.index,
  writeIndex: async (json: string) => {
    store.index = json;
  },
  readNote: async (id: string) => store.notes.get(id) ?? null,
  writeNote: async (id: string, content: string) => {
    store.notes.set(id, content);
  },
  deleteNote: async (id: string) => {
    store.notes.delete(id);
  },
  listNoteFiles: async () =>
    [...store.notes.keys()].map((id) => ({
      id,
      createdAt: 0,
      updatedAt: 0,
    })),
  revealNotesInFinder: async () => {},
};

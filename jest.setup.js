const { NativeModules } = require('react-native');

// In-memory stand-in for the native ScratchPadStorage module (macOS-only).
const store = { index: null, notes: new Map() };

NativeModules.ScratchPadStorage = {
  readIndex: async () => store.index,
  writeIndex: async (json) => {
    store.index = json;
  },
  readNote: async (id) => store.notes.get(id) ?? null,
  writeNote: async (id, content) => {
    store.notes.set(id, content);
  },
  deleteNote: async (id) => {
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

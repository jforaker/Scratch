import { NativeModules } from 'react-native';

export interface NoteFileInfo {
  id: string;
  createdAt: number;
  updatedAt: number;
}

interface ScratchPadStorageNative {
  readIndex(): Promise<string | null>;
  writeIndex(json: string): Promise<void>;
  readNote(id: string): Promise<string | null>;
  writeNote(id: string, content: string): Promise<void>;
  deleteNote(id: string): Promise<void>;
  listNoteFiles(): Promise<NoteFileInfo[]>;
  revealNotesInFinder(): Promise<void>;
}

const native = NativeModules.ScratchPadStorage as ScratchPadStorageNative;

export const readIndex = (): Promise<string | null> => native.readIndex();

export const writeIndex = (json: string): Promise<void> =>
  native.writeIndex(json);

export const readNoteFile = (id: string): Promise<string | null> =>
  native.readNote(id);

export const writeNoteFile = (id: string, content: string): Promise<void> =>
  native.writeNote(id, content);

export const deleteNoteFile = (id: string): Promise<void> =>
  native.deleteNote(id);

export const listNoteFiles = (): Promise<NoteFileInfo[]> =>
  native.listNoteFiles();

export const revealNotesInFinder = (): Promise<void> =>
  native.revealNotesInFinder();

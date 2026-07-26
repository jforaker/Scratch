import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_EDITOR_FONT,
  DEFAULT_EDITOR_FONT_SIZE,
  isEditorFontChoice,
  isEditorFontSize,
  type EditorFontChoice,
  type EditorFontSize,
} from '../constants/appearance';
import {
  DEFAULT_THEME_PERSONA,
  DEFAULT_THEME_SCHEME,
  getThemePreferenceFromLegacyMode,
  isThemeMode,
  isThemePersona,
  isThemeScheme,
  type ThemeMode,
  type ThemePersona,
  type ThemePreference,
  type ThemeScheme,
} from '../constants/theme';
import type { Note } from '../types/Note';
import {
  deleteNoteFile,
  listNoteFiles,
  readIndex,
  readNoteFile,
  writeIndex,
  writeNoteFile,
} from './noteFiles';

const THEME_MODE_KEY = 'theme.mode';
const THEME_SCHEME_KEY = 'theme.scheme';
const THEME_PERSONA_KEY = 'theme.persona';
const EDITOR_FONT_KEY = 'editor.font';
const EDITOR_FONT_SIZE_KEY = 'editor.fontSize';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// --- Note index (metadata for the markdown files on disk) ---

interface IndexEntry {
  id: string;
  createdAt: number;
  updatedAt: number;
}

function isIndexEntry(value: unknown): value is IndexEntry {
  const entry = value as IndexEntry;
  return (
    typeof entry?.id === 'string' &&
    typeof entry?.createdAt === 'number' &&
    typeof entry?.updatedAt === 'number'
  );
}

// null means the index is missing or corrupt (as opposed to empty).
async function readIndexEntries(): Promise<IndexEntry[] | null> {
  const raw = await readIndex();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.notes)) {
      return parsed.notes.filter(isIndexEntry);
    }
  } catch {
    // fall through to null → caller rebuilds from note files
  }
  return null;
}

async function writeIndexEntries(entries: IndexEntry[]): Promise<void> {
  await writeIndex(JSON.stringify({ version: 1, notes: entries }));
}

async function loadIndexEntries(): Promise<IndexEntry[]> {
  const entries = await readIndexEntries();
  if (entries !== null) return entries;

  // Missing/corrupt index: the note files are the source of truth. Rebuild
  // from what's on disk, falling back to file dates for timestamps.
  const files = await listNoteFiles();
  const rebuilt = files.map(({ id, createdAt, updatedAt }) => ({
    id,
    createdAt,
    updatedAt,
  }));
  await writeIndexEntries(rebuilt);
  return rebuilt;
}

// --- Individual notes ---

export async function loadAllNotes(): Promise<Note[]> {
  const entries = await loadIndexEntries();
  const notes = await Promise.all(
    entries.map(async (entry): Promise<Note | null> => {
      const content = await readNoteFile(entry.id);
      if (content === null) return null;
      return { ...entry, content };
    }),
  );

  return notes.filter((note): note is Note => note !== null);
}

export async function saveNoteContent(
  id: string,
  content: string,
): Promise<void> {
  const entries = await loadIndexEntries();
  const entry = entries.find((candidate) => candidate.id === id);

  if (!entry) return;

  await writeNoteFile(id, content);
  entry.updatedAt = Date.now();
  await writeIndexEntries(entries);
}

export async function createNote(): Promise<Note> {
  const id = generateId();
  const now = Date.now();
  const entries = await loadIndexEntries();
  entries.push({ id, createdAt: now, updatedAt: now });

  await writeNoteFile(id, '');
  await writeIndexEntries(entries);

  return { id, content: '', createdAt: now, updatedAt: now };
}

export async function deleteNote(id: string): Promise<void> {
  const entries = await loadIndexEntries();
  const filtered = entries.filter((entry) => entry.id !== id);

  await deleteNoteFile(id);
  await writeIndexEntries(filtered);
}

export async function clearNoteContent(id: string): Promise<void> {
  await saveNoteContent(id, '');
}

// --- UI preferences ---

export async function loadThemePreference(): Promise<ThemePreference> {
  const [storedScheme, storedPersona, storedMode] = await Promise.all([
    AsyncStorage.getItem(THEME_SCHEME_KEY),
    AsyncStorage.getItem(THEME_PERSONA_KEY),
    AsyncStorage.getItem(THEME_MODE_KEY),
  ]);

  const legacyPreference =
    getThemePreferenceFromLegacyMode(storedMode) ??
    (isThemeMode(storedMode)
      ? {
          scheme: storedMode.endsWith('Dark') ? 'dark' : 'light',
          persona: storedMode.startsWith('warmPaper')
            ? 'warmPaper'
            : storedMode.startsWith('terminalMinimal')
              ? 'terminalMinimal'
              : 'refined',
        }
      : null);

  return {
    scheme: isThemeScheme(storedScheme)
      ? storedScheme
      : (legacyPreference?.scheme ?? DEFAULT_THEME_SCHEME),
    persona: isThemePersona(storedPersona)
      ? storedPersona
      : (legacyPreference?.persona ?? DEFAULT_THEME_PERSONA),
  };
}

export async function saveThemeScheme(scheme: ThemeScheme): Promise<void> {
  await AsyncStorage.setItem(THEME_SCHEME_KEY, scheme);
}

export async function saveThemePersona(persona: ThemePersona): Promise<void> {
  await AsyncStorage.setItem(THEME_PERSONA_KEY, persona);
}

export async function loadThemeMode(): Promise<ThemeMode | null> {
  const raw = await AsyncStorage.getItem(THEME_MODE_KEY);

  if (isThemeMode(raw)) return raw;

  return null;
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  await AsyncStorage.setItem(THEME_MODE_KEY, mode);
}

export async function loadEditorFont(): Promise<EditorFontChoice> {
  const raw = await AsyncStorage.getItem(EDITOR_FONT_KEY);

  return isEditorFontChoice(raw) ? raw : DEFAULT_EDITOR_FONT;
}

export async function saveEditorFont(font: EditorFontChoice): Promise<void> {
  await AsyncStorage.setItem(EDITOR_FONT_KEY, font);
}

export async function loadEditorFontSize(): Promise<EditorFontSize> {
  const raw = await AsyncStorage.getItem(EDITOR_FONT_SIZE_KEY);
  const value = raw ? Number(raw) : DEFAULT_EDITOR_FONT_SIZE;

  return isEditorFontSize(value) ? value : DEFAULT_EDITOR_FONT_SIZE;
}

export async function saveEditorFontSize(
  fontSize: EditorFontSize,
): Promise<void> {
  await AsyncStorage.setItem(EDITOR_FONT_SIZE_KEY, String(fontSize));
}


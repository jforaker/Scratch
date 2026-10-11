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
import { clearMarginSlips } from './marginStorage';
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
  shelvedAt: number | null;
  trashedAt: number | null;
}

function isIndexEntry(value: unknown): value is IndexEntry {
  const entry = value as IndexEntry;
  return (
    typeof entry?.id === 'string' &&
    typeof entry?.createdAt === 'number' &&
    typeof entry?.updatedAt === 'number'
  );
}

// Shelf and Trash membership are explicit user decisions, so each is only ever
// set from a real timestamp. Anything else (missing, null, corrupt, a legacy
// "save for later" flag that was never an intentional choice) normalizes to
// "not shelved" / "not trashed".
function normalizeTimestamp(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  return null;
}

// Older indexes may carry a savedForLaterAt field. Reading it here keeps the
// migration idempotent: once rewritten, the entry only has shelvedAt.
function toIndexEntry(value: IndexEntry & { savedForLaterAt?: unknown }) {
  return {
    id: value.id,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    shelvedAt:
      normalizeTimestamp(value.shelvedAt) ??
      normalizeTimestamp(value.savedForLaterAt),
    trashedAt: normalizeTimestamp(value.trashedAt),
  };
}

// null means the index is missing or corrupt (as opposed to empty).
async function readIndexEntries(): Promise<IndexEntry[] | null> {
  const raw = await readIndex();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.notes)) {
      return parsed.notes.filter(isIndexEntry).map(toIndexEntry);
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
    shelvedAt: null,
    trashedAt: null,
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
  updatedAt = Date.now(),
): Promise<void> {
  const entries = await loadIndexEntries();
  const entry = entries.find((candidate) => candidate.id === id);

  if (!entry) return;

  await writeNoteFile(id, content);
  entry.updatedAt = updatedAt;
  await writeIndexEntries(entries);
}

export async function createNote(content = ''): Promise<Note> {
  const id = generateId();
  const now = Date.now();
  const entries = await loadIndexEntries();
  entries.push({
    id,
    createdAt: now,
    updatedAt: now,
    shelvedAt: null,
    trashedAt: null,
  });

  await writeNoteFile(id, content);
  await writeIndexEntries(entries);

  return {
    id,
    content,
    createdAt: now,
    updatedAt: now,
    shelvedAt: null,
    trashedAt: null,
  };
}

// Shelf and Trash membership live in the index only — the markdown file is
// untouched, so both moves are fully reversible.
export async function setNoteShelved(
  id: string,
  shelvedAt: number | null,
): Promise<void> {
  await updateIndexEntry(id, (entry) => {
    entry.shelvedAt = shelvedAt;
  });
}

export async function setNoteTrashed(
  id: string,
  trashedAt: number | null,
): Promise<void> {
  await updateIndexEntry(id, (entry) => {
    entry.trashedAt = trashedAt;
    // A scratch cannot be on the Shelf and in the Trash at once.
    if (trashedAt !== null) entry.shelvedAt = null;
  });
}

async function updateIndexEntry(
  id: string,
  apply: (entry: IndexEntry) => void,
): Promise<void> {
  const entries = await loadIndexEntries();
  const entry = entries.find((candidate) => candidate.id === id);

  if (!entry) return;

  apply(entry);
  await writeIndexEntries(entries);
}

// Permanent: the markdown file goes to Finder's Trash and the index entry is
// dropped. Use setNoteTrashed for the reversible in-app move.
export async function deleteNote(id: string): Promise<void> {
  const entries = await loadIndexEntries();
  const filtered = entries.filter((entry) => entry.id !== id);

  await deleteNoteFile(id);
  await writeIndexEntries(filtered);
  // The margin is a sidecar. Drop it with the file so a deleted scratch
  // does not leave lifted lines behind. Trash keeps the margin for restore.
  await clearMarginSlips(id);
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

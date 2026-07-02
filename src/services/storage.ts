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

const NOTES_INDEX_KEY = 'notes.index';
const NOTE_PREFIX = 'note.';
const THEME_MODE_KEY = 'theme.mode';
const THEME_SCHEME_KEY = 'theme.scheme';
const THEME_PERSONA_KEY = 'theme.persona';
const EDITOR_FONT_KEY = 'editor.font';
const EDITOR_FONT_SIZE_KEY = 'editor.fontSize';

function noteKey(id: string): string {
  return `${NOTE_PREFIX}${id}`;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// --- Note index (ordered list of note IDs) ---

export async function loadNoteIndex(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(NOTES_INDEX_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function saveNoteIndex(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(NOTES_INDEX_KEY, JSON.stringify(ids));
}

// --- Individual notes ---

export async function loadNote(id: string): Promise<Note | null> {
  const raw = await AsyncStorage.getItem(noteKey(id));

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function loadAllNotes(): Promise<Note[]> {
  const ids = await loadNoteIndex();

  if (ids.length === 0) return [];

  const notes = await Promise.all(ids.map((id) => loadNote(id)));

  return notes.filter((note): note is Note => note !== null);
}

export async function saveNoteContent(
  id: string,
  content: string,
): Promise<void> {
  const existing = await loadNote(id);

  if (!existing) return;

  const updated: Note = {
    ...existing,
    content,
    updatedAt: Date.now(),
  };

  await AsyncStorage.setItem(noteKey(id), JSON.stringify(updated));
}

export async function createNote(): Promise<Note> {
  const id = generateId();
  const now = Date.now();
  const note: Note = {
    id,
    content: '',
    createdAt: now,
    updatedAt: now,
  };
  const ids = await loadNoteIndex();
  ids.push(id);

  await AsyncStorage.setItem(noteKey(id), JSON.stringify(note));
  await saveNoteIndex(ids);

  return note;
}

export async function deleteNote(id: string): Promise<void> {
  const ids = await loadNoteIndex();
  const filtered = ids.filter((i) => i !== id);

  await AsyncStorage.removeItem(noteKey(id));
  await saveNoteIndex(filtered);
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

// --- Migration: move old single-note data to multi-note ---

export async function migrateIfNeeded(): Promise<void> {
  const OLD_KEY = 'scratch.content';
  const ids = await loadNoteIndex();

  if (ids.length > 0) return; // already migrated

  const oldContent = await AsyncStorage.getItem(OLD_KEY);
  const note = await createNote();

  if (oldContent) {
    await saveNoteContent(note.id, oldContent);
    await AsyncStorage.removeItem(OLD_KEY);
  }
}

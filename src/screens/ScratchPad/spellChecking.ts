/** Spell check starts off for every launch. It is not stored. */
export function initialSpellCheckingEnabled(): boolean {
  return false;
}

export function toggleSpellChecking(enabled: boolean): boolean {
  return !enabled;
}

/**
 * Option-Command-semicolon. The native text view handles this chord and the
 * Edit ▸ Spelling and Grammar menu item; both report the next value here.
 */
export const SPELL_CHECK_SHORTCUT_LABEL = '⌥⌘;';

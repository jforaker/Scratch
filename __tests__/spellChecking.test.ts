import {
  SPELL_CHECK_SHORTCUT_LABEL,
  initialSpellCheckingEnabled,
  toggleSpellChecking,
} from '../src/screens/ScratchPad/spellChecking';

describe('spell checking toggle', () => {
  it('starts off and clears underlines again when turned off', () => {
    expect(initialSpellCheckingEnabled()).toBe(false);
    expect(SPELL_CHECK_SHORTCUT_LABEL).toBe('⌥⌘;');

    const enabled = toggleSpellChecking(initialSpellCheckingEnabled());
    expect(enabled).toBe(true);
    expect(toggleSpellChecking(enabled)).toBe(false);
  });
});

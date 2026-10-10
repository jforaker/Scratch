import {
  getThemePreferenceFromLegacyMode,
  resolveThemeMode,
} from '../src/constants/theme';

describe('theme preference', () => {
  it('resolves a persona against the scheme and migrates legacy modes', () => {
    expect(resolveThemeMode('system', 'terminalMinimal', 'dark')).toBe(
      'terminalMinimalDark',
    );
    expect(resolveThemeMode('light', 'warmPaper', 'dark')).toBe(
      'warmPaperLight',
    );
    expect(resolveThemeMode('system', 'refined', null)).toBe('refinedLight');

    expect(getThemePreferenceFromLegacyMode('warmPaper')).toEqual({
      scheme: 'light',
      persona: 'warmPaper',
    });
    expect(getThemePreferenceFromLegacyMode('terminalMinimal')).toEqual({
      scheme: 'dark',
      persona: 'terminalMinimal',
    });
    expect(getThemePreferenceFromLegacyMode('nope')).toBeNull();
  });
});

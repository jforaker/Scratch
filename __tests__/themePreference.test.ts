import {
  migrateLegacyMode,
  migrateStoredScheme,
  getTheme,
  isThemePersonality,
  nightTheme,
  paperTheme,
} from '../src/styles/theme';
import { tokensFor } from '@scratch-studios/design';

describe('theme preference', () => {
  it('migrates stored light/dark and legacy persona modes onto Paper and Night', () => {
    expect(migrateStoredScheme('light')).toBe('paper');
    expect(migrateStoredScheme('dark')).toBe('night');
    expect(migrateStoredScheme('system')).toBe('system');
    expect(migrateStoredScheme('nope')).toBeNull();
    expect(migrateLegacyMode('warmPaperDark')).toBe('night');
    expect(migrateLegacyMode('warmPaper')).toBe('paper');
    expect(migrateLegacyMode(null)).toBeNull();
  });

  it('builds both themes from the design tokens', () => {
    expect(paperTheme.colors.accent).toBe(tokensFor('scratch', 'paper').accent);
    expect(nightTheme.colors.accent).toBe(tokensFor('scratch', 'night').accent);
  });

  it('applies the selected personality accent to links and selections', () => {
    const survey = getTheme('paper', 'survey');
    const trace = getTheme('night', 'trace');

    expect(survey.colors.accent).toBe(tokensFor('scratch', 'paper').survey);
    expect(survey.colors.selectionBackground).toBe(
      tokensFor('scratch', 'paper').surveyWash,
    );
    expect(trace.colors.accent).toBe(tokensFor('scratch', 'night').phosphor);
    expect(trace.colors.selectionBackground).toBe(
      tokensFor('scratch', 'night').phosphorSelection,
    );
    expect(isThemePersonality('gauge')).toBe(true);
    expect(isThemePersonality('violet')).toBe(false);
  });

  it('gives every personality distinct surfaces in both modes', () => {
    for (const mode of ['paper', 'night'] as const) {
      const themes = (
        ['survey', 'scratch', 'break', 'trace', 'gauge'] as const
      ).map((personality) => getTheme(mode, personality).colors);
      for (const role of [
        'editorBackground',
        'sidebarBackground',
        'toolbarBackground',
      ] as const) {
        expect(new Set(themes.map((colors) => colors[role])).size).toBe(5);
      }
    }
  });
});

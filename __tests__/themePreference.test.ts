import {
  migrateLegacyMode,
  migrateStoredScheme,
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
    expect(nightTheme.colors.windowBackground).toBe(
      tokensFor('scratch', 'night').ground,
    );
  });
});

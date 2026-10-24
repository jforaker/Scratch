import {
  tokensFor,
  type ThemeName,
  type as typeStyles,
} from '@scratch-studios/design';

/** The Theme setting: System follows the OS; Paper and Night force one. */
export type ThemeScheme = 'system' | 'paper' | 'night';
/** What the app resolved to. These are the design system's theme names. */
export type ThemeMode = ThemeName;

export interface ThemeSchemeOption {
  scheme: ThemeScheme;
  label: string;
}

export const DEFAULT_THEME_SCHEME: ThemeScheme = 'system';

const baseSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl2: 20,
  xl: 24,
  xxl: 32,
  editorX: 48,
  editorY: 32,
} as const;

const baseTypography = {
  editorFontSize: 15,
  editorLineHeight: 25,
  previewFontSize: 16,
  previewLineHeight: 25,
  toolbarFontSize: 13,
  sectionFontSize: 11,
  sidebarFontSize: 13,
  metadataFontSize: 12,
  statusFontSize: 11,
  captionFontSize: 12,
  fontFamily: typeStyles.body.fontFamily,
} as const;

const baseRadius = {
  xs: 5,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  pill: 999,
} as const;

const baseLayout = {
  sidebarWidth: 300,
  toolbarHeight: 60,
  statusBarHeight: 32,
  iconButtonSize: 30,
  noteRowHeight: 32,
  noteTimeWidth: 76,
  editorReadableWidth: 804,
  hairlineWidth: 0.5,
} as const;

export const THEME_SCHEME_OPTIONS: ThemeSchemeOption[] = [
  { scheme: 'system', label: 'System' },
  { scheme: 'paper', label: 'Paper' },
  { scheme: 'night', label: 'Night' },
];

/** Scratch's app roles, filled from the design tokens (instrument 'scratch'). */
function buildColors(mode: ThemeMode) {
  const t = tokensFor('scratch', mode);

  return {
    windowBackground: t.ground,
    sidebarBackground: t.raised,
    toolbarBackground: t.ground,
    editorBackground: t.ground,
    previewBackground: t.ground,
    statusBackground: t.ground,
    textPrimary: t.ink,
    textSecondary: t.inkSoft,
    textTertiary: t.label,
    separator: t.rule,
    separatorStrong: t.ruleStrong,
    selectionBackground: t.selection,
    controlBackground: t.track,
    controlBackgroundActive: t.raised,
    controlBorder: t.ruleStrong,
    searchBackground: t.raised,
    codeBackground: t.track,
    codeBorder: t.rule,
    link: t.accent,
    accent: t.accent,
    // Destructive is clay text; there is no red ground, so its wash is the track.
    destructive: t.clay,
    destructiveBackground: t.track,
    badgeBackground: t.track,
    // Scrims and drop shadows: ink on Paper, the deepest ground on Night.
    shadow: mode === 'night' ? t.track : t.ink,
  } as const;
}

export type ThemeColors = { [K in keyof ReturnType<typeof buildColors>]: string };

export interface AppTheme {
  colors: ThemeColors;
  spacing: typeof baseSpacing;
  typography: typeof baseTypography;
  radius: typeof baseRadius;
  layout: typeof baseLayout;
}

function buildTheme(mode: ThemeMode): AppTheme {
  return {
    colors: buildColors(mode),
    spacing: baseSpacing,
    typography: baseTypography,
    radius: baseRadius,
    layout: baseLayout,
  };
}

export const paperTheme = buildTheme('paper');
export const nightTheme = buildTheme('night');

// Kept so existing imports keep working.
export const lightTheme = paperTheme;
export const darkTheme = nightTheme;

export function getTheme(mode: ThemeMode): AppTheme {
  return mode === 'night' ? nightTheme : paperTheme;
}

export function getColors(mode: ThemeMode): ThemeColors {
  return getTheme(mode).colors;
}

export function isDarkTheme(mode: ThemeMode): boolean {
  return mode === 'night';
}

export function isThemeScheme(value: string | null): value is ThemeScheme {
  return THEME_SCHEME_OPTIONS.some((option) => option.scheme === value);
}

/** Older builds stored light/dark and a persona; map them onto Paper and Night. */
export function migrateStoredScheme(value: string | null): ThemeScheme | null {
  if (isThemeScheme(value)) return value;
  if (value === 'light') return 'paper';
  if (value === 'dark') return 'night';
  return null;
}

export function migrateLegacyMode(value: string | null): ThemeScheme | null {
  if (!value) return null;
  return /dark/i.test(value) || value === 'terminalMinimal' ? 'night' : 'paper';
}

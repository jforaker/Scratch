import {
  tokensFor,
  type ThemeName,
  type as typeStyles,
} from '@scratch-studios/design';

/** The Theme setting: System follows the OS; Paper and Night force one. */
export type ThemeScheme = 'system' | 'paper' | 'night';
/** What the app resolved to. These are the design system's theme names. */
export type ThemeMode = ThemeName;

/** The color personality layered over Paper or Night. */
export type ThemePersonality =
  'survey' | 'scratch' | 'break' | 'trace' | 'gauge';

export interface ThemeSchemeOption {
  scheme: ThemeScheme;
  label: string;
}

export interface ThemePersonalityOption {
  personality: ThemePersonality;
  label: string;
}

export const DEFAULT_THEME_SCHEME: ThemeScheme = 'system';
export const DEFAULT_THEME_PERSONALITY: ThemePersonality = 'survey';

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

export const THEME_PERSONALITY_OPTIONS: ThemePersonalityOption[] = [
  { personality: 'survey', label: 'Survey Blue' },
  { personality: 'scratch', label: 'Cyanotype' },
  { personality: 'break', label: 'Kelp' },
  { personality: 'trace', label: 'Phosphor' },
  { personality: 'gauge', label: 'Slate' },
];

const personalityColors = {
  survey: { accent: 'survey', selection: 'surveyWash' },
  scratch: { accent: 'accent', selection: 'selection' },
  break: { accent: 'nominal', selection: 'nominalSelection' },
  trace: { accent: 'phosphor', selection: 'phosphorSelection' },
  gauge: { accent: 'gaugeAccent', selection: 'gaugeSelection' },
} as const;

// Quietly tinted surfaces keep each personality recognizable across the whole
// window while preserving contrast for the shared ink and status colors.
const personalitySurfaces = {
  survey: {
    paper: ['#F5F6FA', '#EAEDF6', '#EFF1F8', '#E2E7F2'],
    night: ['#11131B', '#191D2B', '#171A26', '#23283A'],
  },
  scratch: {
    paper: ['#F3F7F8', '#E7F0F2', '#EDF4F5', '#DDE9EC'],
    night: ['#101619', '#192328', '#152025', '#223138'],
  },
  break: {
    paper: ['#F4F7F3', '#E8F0E9', '#EDF4ED', '#DDE9DF'],
    night: ['#111713', '#1A261F', '#172119', '#24342A'],
  },
  trace: {
    paper: ['#F7F8EF', '#EFF2DF', '#F3F5E8', '#E6EBCF'],
    night: ['#15170F', '#222719', '#1C2115', '#303722'],
  },
  gauge: {
    paper: ['#F4F6F7', '#E9EEF0', '#EEF2F3', '#DFE6E9'],
    night: ['#121619', '#1D252A', '#182025', '#29343A'],
  },
} as const;

export type AppThemeName = `${ThemeMode}-${ThemePersonality}`;

export function appThemeName(
  mode: ThemeMode,
  personality: ThemePersonality,
): AppThemeName {
  return `${mode}-${personality}`;
}

/** Scratch's app roles, filled from the design tokens (instrument 'scratch'). */
function buildColors(mode: ThemeMode, personality: ThemePersonality) {
  const t = tokensFor('scratch', mode);
  const color = personalityColors[personality];
  const [ground, sidebar, toolbar, track] =
    personalitySurfaces[personality][mode];

  return {
    windowBackground: ground,
    sidebarBackground: sidebar,
    toolbarBackground: toolbar,
    editorBackground: ground,
    previewBackground: ground,
    statusBackground: toolbar,
    textPrimary: t.ink,
    textSecondary: t.inkSoft,
    textTertiary: t.label,
    separator: t.rule,
    separatorStrong: t.ruleStrong,
    selectionBackground: t[color.selection],
    controlBackground: track,
    controlBackgroundActive: sidebar,
    controlBorder: t.ruleStrong,
    searchBackground: toolbar,
    codeBackground: track,
    codeBorder: t.rule,
    link: t[color.accent],
    accent: t[color.accent],
    // Destructive is clay text; there is no red ground, so its wash is the track.
    destructive: t.clay,
    destructiveBackground: t.track,
    badgeBackground: track,
    // Scrims and drop shadows: ink on Paper, the deepest ground on Night.
    shadow: mode === 'night' ? t.track : t.ink,
  } as const;
}

export type ThemeColors = {
  [K in keyof ReturnType<typeof buildColors>]: string;
};

export interface AppTheme {
  colors: ThemeColors;
  spacing: typeof baseSpacing;
  typography: typeof baseTypography;
  radius: typeof baseRadius;
  layout: typeof baseLayout;
}

function buildTheme(mode: ThemeMode, personality: ThemePersonality): AppTheme {
  return {
    colors: buildColors(mode, personality),
    spacing: baseSpacing,
    typography: baseTypography,
    radius: baseRadius,
    layout: baseLayout,
  };
}

// Compatibility exports retain Scratch's original default personality.
export const paperTheme = buildTheme('paper', 'scratch');
export const nightTheme = buildTheme('night', 'scratch');

// Kept so existing imports keep working.
export const lightTheme = paperTheme;
export const darkTheme = nightTheme;

export function getTheme(
  mode: ThemeMode,
  personality: ThemePersonality = DEFAULT_THEME_PERSONALITY,
): AppTheme {
  return buildTheme(mode, personality);
}

export function getColors(
  mode: ThemeMode,
  personality?: ThemePersonality,
): ThemeColors {
  return getTheme(mode, personality).colors;
}

export function isDarkTheme(mode: ThemeMode): boolean {
  return mode === 'night';
}

export function isThemeScheme(value: string | null): value is ThemeScheme {
  return THEME_SCHEME_OPTIONS.some((option) => option.scheme === value);
}

export function isThemePersonality(
  value: string | null,
): value is ThemePersonality {
  return THEME_PERSONALITY_OPTIONS.some(
    (option) => option.personality === value,
  );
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

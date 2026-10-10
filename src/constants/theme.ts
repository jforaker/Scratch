import type { ColorSchemeName } from 'react-native';

export type ThemeScheme = 'system' | 'light' | 'dark';
export type ThemePersona = 'refined' | 'warmPaper' | 'terminalMinimal';
export type ThemeMode =
  | 'refinedLight'
  | 'refinedDark'
  | 'warmPaperLight'
  | 'warmPaperDark'
  | 'terminalMinimalLight'
  | 'terminalMinimalDark';

type LegacyThemeMode =
  'light' | 'dark' | 'refinedDark' | 'warmPaper' | 'terminalMinimal';

export interface ThemeSchemeOption {
  scheme: ThemeScheme;
  label: string;
}

export interface ThemePersonaOption {
  persona: ThemePersona;
  label: string;
  swatchColor: string;
}

export interface ThemeOption {
  mode: ThemeMode;
  label: string;
  menuLabel: string;
  swatchColor: string;
  isDark: boolean;
}

export interface ThemePreference {
  scheme: ThemeScheme;
  persona: ThemePersona;
}

export const DEFAULT_THEME_SCHEME: ThemeScheme = 'system';
export const DEFAULT_THEME_PERSONA: ThemePersona = 'refined';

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
  fontFamily: undefined, // system font
  // editorFontFamily: 'Mono', // 'Menlo',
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

export const refinedLightColors = {
  windowBackground: '#F4F5F7',
  sidebarBackground: '#ECEEF2',
  toolbarBackground: '#F8F8FA',
  editorBackground: '#FCFCFE',
  previewBackground: '#FCFCFE',
  statusBackground: '#F2F3F6',
  textPrimary: '#20242A',
  textSecondary: '#69707A',
  textTertiary: '#9AA1AB',
  separator: '#DDE1E7',
  separatorStrong: '#CDD3DC',
  selectionBackground: '#E7F1F8',
  controlBackground: '#EEF1F5',
  controlBackgroundActive: '#FFFFFF',
  controlBorder: '#D8DDE6',
  searchBackground: '#FFFFFF',
  codeBackground: '#EEF2F6',
  codeBorder: '#DDE3EA',
  link: '#2A78A7',
  accent: '#52B6F1',
  destructive: '#B63D32',
  destructiveBackground: '#F8E7E4',
  badgeBackground: '#E3E7ED',
  shadow: '#000000',
} as const;

export type ThemeColors = { [K in keyof typeof refinedLightColors]: string };

export const refinedDarkColors: ThemeColors = {
  windowBackground: '#141417',
  sidebarBackground: '#17171C',
  toolbarBackground: '#17171C',
  editorBackground: '#111116',
  previewBackground: '#111116',
  statusBackground: '#151519',
  textPrimary: '#E8E8EF',
  textSecondary: '#A4A4B3',
  textTertiary: '#747482',
  separator: '#292933',
  separatorStrong: '#373743',
  selectionBackground: '#183447',
  controlBackground: '#121218',
  controlBackgroundActive: '#24242D',
  controlBorder: '#2D2D38',
  searchBackground: '#101015',
  codeBackground: '#191922',
  codeBorder: '#30303D',
  link: '#73C7FF',
  accent: '#73C7FF',
  destructive: '#FF766D',
  destructiveBackground: '#3C2426',
  badgeBackground: '#25252E',
  shadow: '#000000',
};

export const warmPaperLightColors: ThemeColors = {
  windowBackground: '#EDE8DA',
  sidebarBackground: '#E9E2D2',
  toolbarBackground: '#EFE9DB',
  editorBackground: '#F8F2E6',
  previewBackground: '#F8F2E6',
  statusBackground: '#F1EBDD',
  textPrimary: '#2C2519',
  textSecondary: '#7D6F5A',
  textTertiary: '#A79A83',
  separator: '#D9CFBB',
  separatorStrong: '#C9BBA0',
  selectionBackground: '#E5D5B9',
  controlBackground: '#EAE1CF',
  controlBackgroundActive: '#FFFDF7',
  controlBorder: '#D8CBB5',
  searchBackground: '#F5EEDF',
  codeBackground: '#EFE4D1',
  codeBorder: '#D9CBB1',
  link: '#A85B00',
  accent: '#B26F24',
  destructive: '#A33C28',
  destructiveBackground: '#F0D5C8',
  badgeBackground: '#E1D6C2',
  shadow: '#4A3214',
};

export const warmPaperDarkColors: ThemeColors = {
  windowBackground: '#19150F',
  sidebarBackground: '#1F1A12',
  toolbarBackground: '#1B160F',
  editorBackground: '#15110C',
  previewBackground: '#15110C',
  statusBackground: '#1A150F',
  textPrimary: '#F0E5D0',
  textSecondary: '#B7A68B',
  textTertiary: '#82725E',
  separator: '#302719',
  separatorStrong: '#443722',
  selectionBackground: '#3B2E1C',
  controlBackground: '#211A11',
  controlBackgroundActive: '#332719',
  controlBorder: '#3F321F',
  searchBackground: '#17120C',
  codeBackground: '#201910',
  codeBorder: '#3C2F1D',
  link: '#E3A05A',
  accent: '#D5934B',
  destructive: '#FF7768',
  destructiveBackground: '#40241D',
  badgeBackground: '#2A2216',
  shadow: '#000000',
};

export const terminalMinimalLightColors: ThemeColors = {
  windowBackground: '#EEF3EE',
  sidebarBackground: '#E5ECE5',
  toolbarBackground: '#F2F6F2',
  editorBackground: '#FAFCF9',
  previewBackground: '#FAFCF9',
  statusBackground: '#EDF3ED',
  textPrimary: '#18221B',
  textSecondary: '#667569',
  textTertiary: '#92A096',
  separator: '#D4DED5',
  separatorStrong: '#C2D0C4',
  selectionBackground: '#DCEBDD',
  controlBackground: '#E8EFE8',
  controlBackgroundActive: '#FFFFFF',
  controlBorder: '#CEDBCF',
  searchBackground: '#FFFFFF',
  codeBackground: '#E7EFE8',
  codeBorder: '#D1DED2',
  link: '#377A4E',
  accent: '#3FA465',
  destructive: '#B64035',
  destructiveBackground: '#F2DFDA',
  badgeBackground: '#DDE7DE',
  shadow: '#000000',
};

export const terminalMinimalDarkColors: ThemeColors = {
  windowBackground: '#080A09',
  sidebarBackground: '#080C0A',
  toolbarBackground: '#080A09',
  editorBackground: '#050807',
  previewBackground: '#050807',
  statusBackground: '#080C0A',
  textPrimary: '#D6DED7',
  textSecondary: '#92A196',
  textTertiary: '#526157',
  separator: '#132018',
  separatorStrong: '#1D2E23',
  selectionBackground: '#112018',
  controlBackground: '#07100B',
  controlBackgroundActive: '#132018',
  controlBorder: '#1B2B20',
  searchBackground: '#07100B',
  codeBackground: '#0C120F',
  codeBorder: '#1B2B20',
  link: '#8AA994',
  accent: '#79F29C',
  destructive: '#F26D6D',
  destructiveBackground: '#2E1717',
  badgeBackground: '#101911',
  shadow: '#000000',
};

export const lightColors = refinedLightColors;
export const darkColors = refinedDarkColors;

export const THEME_SCHEME_OPTIONS: ThemeSchemeOption[] = [
  { scheme: 'system', label: 'System' },
  { scheme: 'light', label: 'Light' },
  { scheme: 'dark', label: 'Dark' },
];

export const THEME_PERSONA_OPTIONS: ThemePersonaOption[] = [
  {
    persona: 'refined',
    label: 'Refined',
    swatchColor: refinedLightColors.accent,
  },
  {
    persona: 'warmPaper',
    label: 'Warm Paper',
    swatchColor: warmPaperLightColors.accent,
  },
  {
    persona: 'terminalMinimal',
    label: 'Terminal Minimal',
    swatchColor: terminalMinimalDarkColors.accent,
  },
];

export const THEME_OPTIONS: ThemeOption[] = [
  {
    mode: 'refinedLight',
    label: 'Refined Light',
    menuLabel: 'Refined Light',
    swatchColor: refinedLightColors.accent,
    isDark: false,
  },
  {
    mode: 'refinedDark',
    label: 'Refined Dark',
    menuLabel: 'Refined Dark',
    swatchColor: refinedDarkColors.accent,
    isDark: true,
  },
  {
    mode: 'warmPaperLight',
    label: 'Warm Paper Light',
    menuLabel: 'Warm Paper Light',
    swatchColor: warmPaperLightColors.accent,
    isDark: false,
  },
  {
    mode: 'warmPaperDark',
    label: 'Warm Paper Dark',
    menuLabel: 'Warm Paper Dark',
    swatchColor: warmPaperDarkColors.accent,
    isDark: true,
  },
  {
    mode: 'terminalMinimalLight',
    label: 'Terminal Minimal Light',
    menuLabel: 'Terminal Minimal Light',
    swatchColor: terminalMinimalLightColors.accent,
    isDark: false,
  },
  {
    mode: 'terminalMinimalDark',
    label: 'Terminal Minimal Dark',
    menuLabel: 'Terminal Minimal Dark',
    swatchColor: terminalMinimalDarkColors.accent,
    isDark: true,
  },
];

const THEME_MODES: ThemeMode[] = [
  'refinedLight',
  'refinedDark',
  'warmPaperLight',
  'warmPaperDark',
  'terminalMinimalLight',
  'terminalMinimalDark',
];

const LEGACY_THEME_MODES: LegacyThemeMode[] = [
  'light',
  'dark',
  'refinedDark',
  'warmPaper',
  'terminalMinimal',
];

export interface AppTheme {
  colors: ThemeColors;
  spacing: typeof baseSpacing;
  typography: typeof baseTypography;
  radius: typeof baseRadius;
  layout: typeof baseLayout;
}

const baseTheme = {
  spacing: baseSpacing,
  typography: baseTypography,
  radius: baseRadius,
  layout: baseLayout,
} as const;

export const refinedLightTheme: AppTheme = {
  ...baseTheme,
  colors: refinedLightColors,
};

export const refinedDarkTheme: AppTheme = {
  ...baseTheme,
  colors: refinedDarkColors,
};

export const warmPaperLightTheme: AppTheme = {
  ...baseTheme,
  colors: warmPaperLightColors,
};

export const warmPaperDarkTheme: AppTheme = {
  ...baseTheme,
  colors: warmPaperDarkColors,
};

export const terminalMinimalLightTheme: AppTheme = {
  ...baseTheme,
  colors: terminalMinimalLightColors,
};

export const terminalMinimalDarkTheme: AppTheme = {
  ...baseTheme,
  colors: terminalMinimalDarkColors,
};

export const lightTheme = refinedLightTheme;
export const darkTheme = refinedDarkTheme;

export function getTheme(mode: ThemeMode): AppTheme {
  switch (mode) {
    case 'refinedDark':
      return refinedDarkTheme;
    case 'warmPaperLight':
      return warmPaperLightTheme;
    case 'warmPaperDark':
      return warmPaperDarkTheme;
    case 'terminalMinimalLight':
      return terminalMinimalLightTheme;
    case 'terminalMinimalDark':
      return terminalMinimalDarkTheme;
    case 'refinedLight':
    default:
      return refinedLightTheme;
  }
}

export function getColors(mode: ThemeMode): ThemeColors {
  return getTheme(mode).colors;
}

export function isDarkTheme(mode: ThemeMode): boolean {
  return THEME_OPTIONS.find((option) => option.mode === mode)?.isDark ?? false;
}

export function isThemeMode(value: string | null): value is ThemeMode {
  return THEME_MODES.some((mode) => mode === value);
}

export function isLegacyThemeMode(
  value: string | null,
): value is LegacyThemeMode {
  return LEGACY_THEME_MODES.some((mode) => mode === value);
}

export function isThemeScheme(value: string | null): value is ThemeScheme {
  return THEME_SCHEME_OPTIONS.some((option) => option.scheme === value);
}

export function isThemePersona(value: string | null): value is ThemePersona {
  return THEME_PERSONA_OPTIONS.some((option) => option.persona === value);
}

export function resolveThemeMode(
  scheme: ThemeScheme,
  persona: ThemePersona,
  systemColorScheme: ColorSchemeName,
): ThemeMode {
  const resolvedScheme =
    scheme === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : scheme;

  return getThemeModeForPersona(persona, resolvedScheme);
}

export function getThemeModeForPersona(
  persona: ThemePersona,
  scheme: Exclude<ThemeScheme, 'system'>,
): ThemeMode {
  switch (persona) {
    case 'warmPaper':
      return scheme === 'dark' ? 'warmPaperDark' : 'warmPaperLight';
    case 'terminalMinimal':
      return scheme === 'dark' ? 'terminalMinimalDark' : 'terminalMinimalLight';
    case 'refined':
    default:
      return scheme === 'dark' ? 'refinedDark' : 'refinedLight';
  }
}

export function getThemePreferenceFromMode(mode: ThemeMode): ThemePreference {
  switch (mode) {
    case 'refinedDark':
      return { scheme: 'dark', persona: 'refined' };
    case 'warmPaperLight':
      return { scheme: 'light', persona: 'warmPaper' };
    case 'warmPaperDark':
      return { scheme: 'dark', persona: 'warmPaper' };
    case 'terminalMinimalLight':
      return { scheme: 'light', persona: 'terminalMinimal' };
    case 'terminalMinimalDark':
      return { scheme: 'dark', persona: 'terminalMinimal' };
    case 'refinedLight':
    default:
      return { scheme: 'light', persona: 'refined' };
  }
}

export function getThemePreferenceFromLegacyMode(
  value: string | null,
): ThemePreference | null {
  if (!isLegacyThemeMode(value)) {
    return null;
  }

  switch (value) {
    case 'dark':
    case 'refinedDark':
      return { scheme: 'dark', persona: 'refined' };
    case 'warmPaper':
      return { scheme: 'light', persona: 'warmPaper' };
    case 'terminalMinimal':
      return { scheme: 'dark', persona: 'terminalMinimal' };
    case 'light':
    default:
      return { scheme: 'light', persona: 'refined' };
  }
}

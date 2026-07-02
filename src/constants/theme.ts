export type ThemeMode =
  'light' | 'dark' | 'refinedDark' | 'warmPaper' | 'terminalMinimal';

export interface ThemeOption {
  mode: ThemeMode;
  label: string;
  menuLabel: string;
  swatchColor: string;
  isDark: boolean;
}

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

export const lightColors = {
  windowBackground: '#F7F6F3',
  sidebarBackground: '#EFEEEA',
  toolbarBackground: '#F9F8F5',
  editorBackground: '#FFFEFB',
  previewBackground: '#FFFEFB',
  statusBackground: '#F6F4F0',
  textPrimary: '#202124',
  textSecondary: '#6D6F73',
  textTertiary: '#97999D',
  separator: '#E0DDD7',
  separatorStrong: '#D4D0C8',
  selectionBackground: '#ECE8E1',
  controlBackground: '#F1EFEB',
  controlBackgroundActive: '#FFFFFF',
  controlBorder: '#DCD8D1',
  searchBackground: '#FFFFFF',
  codeBackground: '#F1EFEB',
  codeBorder: '#E1DDD6',
  link: '#2672B9',
  accent: '#2672B9',
  destructive: '#B63D32',
  destructiveBackground: '#F8E7E4',
  badgeBackground: '#E6E3DF',
  shadow: '#000000',
} as const;

export const darkColors = {
  windowBackground: '#202021',
  sidebarBackground: '#262627',
  toolbarBackground: '#222223',
  editorBackground: '#1C1C1D',
  previewBackground: '#1C1C1D',
  statusBackground: '#202021',
  textPrimary: '#E9E7E2',
  textSecondary: '#A19E97',
  textTertiary: '#77736D',
  separator: '#333334',
  separatorStrong: '#3F3F40',
  selectionBackground: '#34332F',
  controlBackground: '#2D2D2E',
  controlBackgroundActive: '#39393A',
  controlBorder: '#3B3B3C',
  searchBackground: '#303031',
  codeBackground: '#252526',
  codeBorder: '#3A3A3B',
  link: '#74A7D8',
  accent: '#74A7D8',
  destructive: '#F07167',
  destructiveBackground: '#402A28',
  badgeBackground: '#303031',
  shadow: '#000000',
} as const;

export type ThemeColors = { [K in keyof typeof lightColors]: string };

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

export const warmPaperColors: ThemeColors = {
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

export const terminalMinimalColors: ThemeColors = {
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

export const THEME_OPTIONS: ThemeOption[] = [
  {
    mode: 'light',
    label: 'Light',
    menuLabel: 'Classic Light',
    swatchColor: lightColors.editorBackground,
    isDark: false,
  },
  {
    mode: 'dark',
    label: 'Dark',
    menuLabel: 'Classic Dark',
    swatchColor: darkColors.editorBackground,
    isDark: true,
  },
  {
    mode: 'refinedDark',
    label: 'Refined Dark',
    menuLabel: 'Refined Dark',
    swatchColor: refinedDarkColors.accent,
    isDark: true,
  },
  {
    mode: 'warmPaper',
    label: 'Warm Paper',
    menuLabel: 'Warm Paper',
    swatchColor: warmPaperColors.accent,
    isDark: false,
  },
  {
    mode: 'terminalMinimal',
    label: 'Terminal Minimal',
    menuLabel: 'Terminal Minimal',
    swatchColor: terminalMinimalColors.accent,
    isDark: true,
  },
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

export const lightTheme: AppTheme = {
  ...baseTheme,
  colors: lightColors,
};

export const darkTheme: AppTheme = {
  ...baseTheme,
  colors: darkColors,
};

export const refinedDarkTheme: AppTheme = {
  ...baseTheme,
  colors: refinedDarkColors,
};

export const warmPaperTheme: AppTheme = {
  ...baseTheme,
  colors: warmPaperColors,
};

export const terminalMinimalTheme: AppTheme = {
  ...baseTheme,
  colors: terminalMinimalColors,
};

export function getColors(mode: ThemeMode): ThemeColors {
  return getTheme(mode).colors;
}

export function getTheme(mode: ThemeMode): AppTheme {
  switch (mode) {
    case 'dark':
      return darkTheme;
    case 'refinedDark':
      return refinedDarkTheme;
    case 'warmPaper':
      return warmPaperTheme;
    case 'terminalMinimal':
      return terminalMinimalTheme;
    case 'light':
    default:
      return lightTheme;
  }
}

export function isDarkTheme(mode: ThemeMode): boolean {
  return THEME_OPTIONS.find((option) => option.mode === mode)?.isDark ?? false;
}

export function isThemeMode(value: string | null): value is ThemeMode {
  return THEME_OPTIONS.some((option) => option.mode === value);
}

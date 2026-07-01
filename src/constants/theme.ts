export type ThemeMode = 'light' | 'dark';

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
  editorFontSize: 16,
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
  destructive: '#F07167',
  destructiveBackground: '#402A28',
  badgeBackground: '#303031',
  shadow: '#000000',
} as const;

export type ThemeColors = { [K in keyof typeof lightColors]: string };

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

export function getColors(mode: ThemeMode): ThemeColors {
  return mode === 'dark' ? darkColors : lightColors;
}

export function getTheme(mode: ThemeMode): AppTheme {
  return mode === 'dark' ? darkTheme : lightTheme;
}

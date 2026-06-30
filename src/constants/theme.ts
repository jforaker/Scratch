export type ThemeMode = 'light' | 'dark';

const baseSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  editorX: 44,
  editorY: 30,
} as const;

const baseTypography = {
  editorFontSize: 16,
  editorLineHeight: 25,
  previewFontSize: 16,
  previewLineHeight: 25,
  toolbarFontSize: 14,
  sectionFontSize: 13,
  sidebarFontSize: 14,
  captionFontSize: 12,
  fontFamily: undefined, // system font
  editorFontFamily: 'Menlo',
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
  toolbarHeight: 58,
  statusBarHeight: 34,
  iconButtonSize: 30,
  noteRowHeight: 34,
  hairlineWidth: 0.5,
} as const;

export const lightColors = {
  windowBackground: '#FBFAF8',
  sidebarBackground: '#F3F1EE',
  toolbarBackground: '#FBFAF8',
  editorBackground: '#FFFEFC',
  previewBackground: '#FFFEFC',
  textPrimary: '#202124',
  textSecondary: '#6D6F73',
  textTertiary: '#97999D',
  separator: '#DFDCD7',
  separatorStrong: '#D3CFC8',
  selectionBackground: '#E7E3DC',
  controlBackground: '#F2F0ED',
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
  windowBackground: '#1F1F20',
  sidebarBackground: '#252527',
  toolbarBackground: '#202022',
  editorBackground: '#1B1B1C',
  previewBackground: '#1B1B1C',
  textPrimary: '#ECEAE6',
  textSecondary: '#A5A29C',
  textTertiary: '#77746E',
  separator: '#343436',
  separatorStrong: '#424245',
  selectionBackground: '#3A3834',
  controlBackground: '#2A2A2C',
  controlBackgroundActive: '#3A3A3D',
  controlBorder: '#3D3D40',
  searchBackground: '#29292B',
  codeBackground: '#242426',
  codeBorder: '#39393C',
  link: '#74A7D8',
  destructive: '#F07167',
  destructiveBackground: '#402A28',
  badgeBackground: '#343436',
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

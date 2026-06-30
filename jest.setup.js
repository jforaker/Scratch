/* eslint-env jest */

const mockTheme = {
  colors: {
    background: '#F8F4E6',
    text: '#2B2A26',
    headerBackground: '#FFF9E8',
    headerBorder: '#E6DEC8',
    clearButton: '#BE4A3F',
    clearButtonPressed: '#A33D33',
    placeholder: '#8D8778',
    sidebarSelected: '#EFE4C6',
    addButtonBackground: '#F2E7C9',
    iconButtonBackground: '#E9DDBD',
    clearButtonText: '#FFFFFF',
  },
  spacing: {
    padding: 16,
    headerPaddingVertical: 10,
    headerPaddingHorizontal: 16,
    noteItemVertical: 10,
    noteItemHorizontal: 12,
    buttonHorizontal: 12,
  },
  typography: {
    fontSize: 15,
    headerFontSize: 16,
    listFontSize: 13,
    fontFamily: 'Noto Sans',
  },
  radius: {
    sm: 4,
    md: 8,
    pill: 15,
  },
  layout: {
    sidebarWidth: 220,
    iconButtonSize: 30,
    sidebarToggleWidth: 28,
    hairlineWidth: 0.5,
  },
};

jest.mock('react-native-unistyles', () => ({
  UnistylesRegistry: {
    addThemes: jest.fn(),
    addConfig: jest.fn(),
  },
  UnistylesRuntime: {
    setTheme: jest.fn(),
  },
  createStyleSheet: (factory) => factory(mockTheme),
  useStyles: (stylesheet) => ({
    styles: stylesheet,
    theme: mockTheme,
  }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
  multiGet: jest.fn(() => Promise.resolve([])),
  multiSet: jest.fn(() => Promise.resolve()),
  multiRemove: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-vector-icons/lucide', () => ({
  Lucide: () => null,
}));

jest.mock('@react-native-vector-icons/ionicons', () => () => null);

jest.mock('lucide-react-native', () => ({
  FileMinusCorner: () => null,
}));

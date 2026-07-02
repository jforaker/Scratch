import { UnistylesRegistry } from 'react-native-unistyles';
import { Appearance } from 'react-native';
import { UnistylesRuntime } from 'react-native-unistyles';
import {
  DEFAULT_THEME_PERSONA,
  DEFAULT_THEME_SCHEME,
  refinedDarkTheme,
  refinedLightTheme,
  resolveThemeMode,
  terminalMinimalDarkTheme,
  terminalMinimalLightTheme,
  warmPaperDarkTheme,
  warmPaperLightTheme,
} from './constants/theme';

UnistylesRegistry.addThemes({
  refinedLight: refinedLightTheme,
  refinedDark: refinedDarkTheme,
  warmPaperLight: warmPaperLightTheme,
  warmPaperDark: warmPaperDarkTheme,
  terminalMinimalLight: terminalMinimalLightTheme,
  terminalMinimalDark: terminalMinimalDarkTheme,
});

UnistylesRegistry.addConfig({
  adaptiveThemes: false,
});

const initialTheme = resolveThemeMode(
  DEFAULT_THEME_SCHEME,
  DEFAULT_THEME_PERSONA,
  Appearance.getColorScheme(),
);
UnistylesRuntime.setTheme(initialTheme);

import { UnistylesRegistry, UnistylesRuntime } from 'react-native-unistyles';
import { Appearance } from 'react-native';
import { DEFAULT_THEME_SCHEME, nightTheme, paperTheme } from './theme';

UnistylesRegistry.addThemes({
  paper: paperTheme,
  night: nightTheme,
});

UnistylesRegistry.addConfig({
  adaptiveThemes: false,
});

const initialTheme =
  DEFAULT_THEME_SCHEME === 'system' && Appearance.getColorScheme() === 'dark'
    ? 'night'
    : 'paper';
UnistylesRuntime.setTheme(initialTheme);

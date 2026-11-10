import { UnistylesRegistry, UnistylesRuntime } from 'react-native-unistyles';
import { Appearance } from 'react-native';
import {
  DEFAULT_THEME_SCHEME,
  appThemeName,
  getTheme,
} from './theme';

UnistylesRegistry.addThemes({
  'paper-survey': getTheme('paper', 'survey'),
  'night-survey': getTheme('night', 'survey'),
  'paper-scratch': getTheme('paper', 'scratch'),
  'night-scratch': getTheme('night', 'scratch'),
  'paper-break': getTheme('paper', 'break'),
  'night-break': getTheme('night', 'break'),
  'paper-trace': getTheme('paper', 'trace'),
  'night-trace': getTheme('night', 'trace'),
  'paper-gauge': getTheme('paper', 'gauge'),
  'night-gauge': getTheme('night', 'gauge'),
});

UnistylesRegistry.addConfig({
  adaptiveThemes: false,
});

const initialTheme =
  DEFAULT_THEME_SCHEME === 'system' && Appearance.getColorScheme() === 'dark'
    ? appThemeName('night', 'survey')
    : appThemeName('paper', 'survey');
UnistylesRuntime.setTheme(initialTheme);

import 'react-native-unistyles';
import type { AppTheme, AppThemeName } from '../styles/theme';

declare module 'react-native-unistyles' {
  interface UnistylesThemes extends Record<AppThemeName, AppTheme> {}
}

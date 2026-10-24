import 'react-native-unistyles';
import type { AppTheme } from '../styles/theme';

declare module 'react-native-unistyles' {
  interface UnistylesThemes {
    paper: AppTheme;
    night: AppTheme;
  }
}

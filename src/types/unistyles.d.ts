import 'react-native-unistyles';
import type { AppTheme } from '../constants/theme';

declare module 'react-native-unistyles' {
  interface UnistylesThemes {
    refinedLight: AppTheme;
    refinedDark: AppTheme;
    warmPaperLight: AppTheme;
    warmPaperDark: AppTheme;
    terminalMinimalLight: AppTheme;
    terminalMinimalDark: AppTheme;
  }
}

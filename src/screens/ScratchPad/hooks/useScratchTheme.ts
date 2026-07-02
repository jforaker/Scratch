import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { UnistylesRuntime } from 'react-native-unistyles';
import type { ThemeMode } from '../../../constants/theme';
import { loadThemeMode, saveThemeMode } from '../../../services/storage';

interface UseScratchThemeOptions {
  onCloseMenus: () => void;
}

export function useScratchTheme({ onCloseMenus }: UseScratchThemeOptions) {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const systemColorScheme = useColorScheme();

  useEffect(() => {
    const loadTheme = async () => {
      const savedTheme = await loadThemeMode();
      const resolvedTheme: ThemeMode =
        savedTheme ?? (systemColorScheme === 'dark' ? 'dark' : 'light');
      setThemeMode(resolvedTheme);
      UnistylesRuntime.setTheme(resolvedTheme);
    };
    loadTheme();
  }, [systemColorScheme]);

  const changeTheme = (nextTheme: ThemeMode) => {
    if (nextTheme === themeMode) {
      onCloseMenus();
      return;
    }

    setThemeMode(nextTheme);
    UnistylesRuntime.setTheme(nextTheme);
    saveThemeMode(nextTheme);
    onCloseMenus();
  };

  return {
    themeMode,
    changeTheme,
  };
}

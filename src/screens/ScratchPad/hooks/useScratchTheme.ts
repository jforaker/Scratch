import { useCallback, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { UnistylesRuntime } from 'react-native-unistyles';
import {
  DEFAULT_EDITOR_FONT,
  DEFAULT_EDITOR_FONT_SIZE,
  type EditorFontChoice,
  type EditorFontSize,
} from '../../../constants/appearance';
import {
  DEFAULT_THEME_PERSONA,
  DEFAULT_THEME_SCHEME,
  getThemePreferenceFromMode,
  resolveThemeMode,
  type ThemeMode,
  type ThemePersona,
  type ThemeScheme,
} from '../../../constants/theme';
import {
  loadEditorFont,
  loadEditorFontSize,
  loadThemePreference,
  saveEditorFont,
  saveEditorFontSize,
  saveThemeMode,
  saveThemePersona,
  saveThemeScheme,
} from '../../../services/storage';

interface UseScratchThemeOptions {
  onCloseMenus: () => void;
}

export function useScratchTheme({ onCloseMenus }: UseScratchThemeOptions) {
  const systemColorScheme = useColorScheme();
  const [themeScheme, setThemeScheme] =
    useState<ThemeScheme>(DEFAULT_THEME_SCHEME);
  const [themePersona, setThemePersona] = useState<ThemePersona>(
    DEFAULT_THEME_PERSONA,
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    resolveThemeMode(
      DEFAULT_THEME_SCHEME,
      DEFAULT_THEME_PERSONA,
      systemColorScheme,
    ),
  );
  const [editorFont, setEditorFont] =
    useState<EditorFontChoice>(DEFAULT_EDITOR_FONT);
  const [editorFontSize, setEditorFontSize] = useState<EditorFontSize>(
    DEFAULT_EDITOR_FONT_SIZE,
  );

  useEffect(() => {
    let isMounted = true;

    const loadAppearance = async () => {
      const [savedTheme, savedEditorFont, savedEditorFontSize] =
        await Promise.all([
          loadThemePreference(),
          loadEditorFont(),
          loadEditorFontSize(),
        ]);

      if (!isMounted) {
        return;
      }

      setThemeScheme(savedTheme.scheme);
      setThemePersona(savedTheme.persona);
      setEditorFont(savedEditorFont);
      setEditorFontSize(savedEditorFontSize);
    };

    loadAppearance();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const resolvedTheme = resolveThemeMode(
      themeScheme,
      themePersona,
      systemColorScheme,
    );

    setThemeMode(resolvedTheme);
    UnistylesRuntime.setTheme(resolvedTheme);
  }, [systemColorScheme, themePersona, themeScheme]);

  const changeTheme = useCallback(
    (nextTheme: ThemeMode) => {
      const nextPreference = getThemePreferenceFromMode(nextTheme);

      setThemeScheme(nextPreference.scheme);
      setThemePersona(nextPreference.persona);
      saveThemeScheme(nextPreference.scheme);
      saveThemePersona(nextPreference.persona);
      saveThemeMode(nextTheme);

      onCloseMenus();
    },
    [onCloseMenus],
  );

  const changeThemeScheme = useCallback(
    (nextScheme: ThemeScheme) => {
      if (nextScheme === themeScheme) {
        return;
      }

      setThemeScheme(nextScheme);
      saveThemeScheme(nextScheme);
    },
    [themeScheme],
  );

  const changeThemePersona = useCallback(
    (nextPersona: ThemePersona) => {
      if (nextPersona === themePersona) {
        return;
      }

      setThemePersona(nextPersona);
      saveThemePersona(nextPersona);
    },
    [themePersona],
  );

  const changeEditorFont = useCallback(
    (nextFont: EditorFontChoice) => {
      if (nextFont === editorFont) {
        return;
      }

      setEditorFont(nextFont);
      saveEditorFont(nextFont);
    },
    [editorFont],
  );

  const changeEditorFontSize = useCallback(
    (nextFontSize: EditorFontSize) => {
      if (nextFontSize === editorFontSize) {
        return;
      }

      setEditorFontSize(nextFontSize);
      saveEditorFontSize(nextFontSize);
    },
    [editorFontSize],
  );

  return {
    themeScheme,
    themePersona,
    themeMode,
    editorFont,
    editorFontSize,
    changeTheme,
    changeThemeScheme,
    changeThemePersona,
    changeEditorFont,
    changeEditorFontSize,
  };
}

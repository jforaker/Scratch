import { useCallback, useEffect, useState } from 'react';
import { NativeModules } from 'react-native';
import { useTokens } from '@scratch-studios/design';
import { UnistylesRuntime } from 'react-native-unistyles';
import {
  DEFAULT_EDITOR_FONT,
  DEFAULT_EDITOR_FONT_SIZE,
  type EditorFontChoice,
  type EditorFontSize,
} from '../../../styles/appearance';
import {
  DEFAULT_THEME_SCHEME,
  type ThemeScheme,
} from '../../../styles/theme';
import {
  loadEditorFont,
  loadEditorFontSize,
  loadThemeScheme,
  saveEditorFont,
  saveEditorFontSize,
  saveThemeScheme,
} from '../../../services/storage';

export function useScratchTheme() {
  const [themeScheme, setThemeScheme] =
    useState<ThemeScheme>(DEFAULT_THEME_SCHEME);
  // One resolver for the whole app: follows the system unless Paper or Night is forced.
  const { themeName: themeMode } = useTokens(
    'scratch',
    themeScheme === 'system' ? undefined : themeScheme,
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
          loadThemeScheme(),
          loadEditorFont(),
          loadEditorFontSize(),
        ]);

      if (!isMounted) {
        return;
      }

      setThemeScheme(savedTheme);
      setEditorFont(savedEditorFont);
      setEditorFontSize(savedEditorFontSize);
    };

    loadAppearance();

    return () => {
      isMounted = false;
    };
  }, []);

  // The single switch: the same choice drives the RN theme and the native views.
  useEffect(() => {
    UnistylesRuntime.setTheme(themeMode);
    NativeModules.ScratchPadStorage?.setTheme?.(themeScheme);
  }, [themeMode, themeScheme]);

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
    themeMode,
    editorFont,
    editorFontSize,
    changeThemeScheme,
    changeEditorFont,
    changeEditorFontSize,
  };
}

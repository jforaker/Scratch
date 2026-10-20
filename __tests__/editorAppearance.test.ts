import {
  EDITOR_FONT_CHOICES,
  getEditorFontPreviewStyle,
  getEditorLineHeight,
  isEditorFontChoice,
  isEditorFontSize,
} from '../src/constants/appearance';

describe('editor appearance', () => {
  it('accepts only the built-in font choices and sizes', () => {
    expect(isEditorFontChoice('Quattro')).toBe(true);
    expect(isEditorFontChoice('Comic Sans')).toBe(false);
    expect(isEditorFontChoice(null)).toBe(false);

    expect(isEditorFontSize(15)).toBe(true);
    expect(isEditorFontSize(11)).toBe(false);

    expect(getEditorLineHeight(15)).toBe(25);
    expect(getEditorLineHeight(12)).toBe(20);
  });

  it('returns a React Native text style for each editor font', () => {
    expect(getEditorFontPreviewStyle('SF Mono', 15)).toEqual({
      fontFamily: 'Menlo',
      fontSize: 15,
      lineHeight: 25,
    });
    expect(getEditorFontPreviewStyle('SF Pro', 12)).toEqual({
      fontFamily: 'System',
      fontSize: 12,
      lineHeight: 20,
    });
    expect(getEditorFontPreviewStyle('Quattro', 18)).toEqual({
      fontFamily: 'iAWriterQuattroS-Regular',
      fontSize: 18,
      lineHeight: 30,
    });

    for (const font of EDITOR_FONT_CHOICES) {
      expect(getEditorFontPreviewStyle(font, 15).fontFamily).not.toBe('system');
    }
  });
});

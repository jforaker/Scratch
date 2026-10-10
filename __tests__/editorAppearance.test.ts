import {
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
});

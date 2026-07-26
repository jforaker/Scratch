export const EDITOR_FONT_CHOICES = ['SF Mono', 'SF Pro', 'Quattro'] as const;

export type EditorFontChoice = (typeof EDITOR_FONT_CHOICES)[number];

// Values understood by the native editor: undefined -> SF Mono (default),
// 'system' -> SF Pro, otherwise a PostScript font name.
export const EDITOR_FONT_FAMILIES: Record<
  EditorFontChoice,
  string | undefined
> = {
  'SF Mono': undefined,
  'SF Pro': 'system',
  Quattro: 'iAWriterQuattroS-Regular',
};

// Real font family names for previewing in RN <Text>, since EDITOR_FONT_FAMILIES
// uses sentinel values ('system', undefined) that only the native editor understands.
export const EDITOR_FONT_PREVIEW_FAMILIES: Record<
  EditorFontChoice,
  string | undefined
> = {
  'SF Mono': 'Menlo',
  'SF Pro': undefined,
  Quattro: 'iAWriterQuattroS-Regular',
};

export const EDITOR_FONT_SIZES = [12, 13, 14, 15, 16, 17, 18] as const;

export type EditorFontSize = (typeof EDITOR_FONT_SIZES)[number];

export const DEFAULT_EDITOR_FONT: EditorFontChoice = 'SF Pro';
export const DEFAULT_EDITOR_FONT_SIZE: EditorFontSize = 15;

export function isEditorFontChoice(
  value: string | null,
): value is EditorFontChoice {
  return EDITOR_FONT_CHOICES.some((choice) => choice === value);
}

export function isEditorFontSize(value: number): value is EditorFontSize {
  return EDITOR_FONT_SIZES.some((size) => size === value);
}

export function getEditorLineHeight(fontSize: EditorFontSize): number {
  return Math.round(fontSize * 1.65);
}

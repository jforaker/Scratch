import React, { useCallback, useState } from 'react';
import {
  requireNativeComponent,
  type ViewStyle,
  type StyleProp,
  type NativeSyntheticEvent,
} from 'react-native';

interface NativeScratchEditorNativeProps {
  text: string;
  placeholder?: string;
  fontSize?: number;
  fontFamily?: string;
  lineHeight?: number;
  textInsetHorizontal?: number;
  textInsetVertical?: number;
  contentMaxWidth?: number;
  editable?: boolean;
  darkMode?: boolean;
  textColor?: string;
  insertionPointColor?: string;
  selectionBackgroundColor?: string;
  placeholderColor?: string;
  onChange?: (event: NativeSyntheticEvent<{ text: string }>) => void;
  style?: StyleProp<ViewStyle>;
}

const NativeScratchEditorView =
  requireNativeComponent<NativeScratchEditorNativeProps>('NativeScratchEditor');

interface NativeScratchEditorProps {
  text: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  fontSize?: number;
  fontFamily?: string;
  lineHeight?: number;
  textInsetHorizontal?: number;
  textInsetVertical?: number;
  contentMaxWidth?: number;
  editable?: boolean;
  darkMode?: boolean;
  textColor?: string;
  insertionPointColor?: string;
  selectionBackgroundColor?: string;
  placeholderColor?: string;
  style?: StyleProp<ViewStyle>;
}

export default function NativeScratchEditor({
  text,
  onChangeText,
  placeholder,
  fontSize = 16,
  fontFamily,
  lineHeight = 25,
  textInsetHorizontal = 44,
  textInsetVertical = 30,
  contentMaxWidth = 0,
  editable = true,
  darkMode = false,
  textColor,
  insertionPointColor,
  selectionBackgroundColor,
  placeholderColor,
  style,
}: NativeScratchEditorProps) {
  const [initialText] = useState(text);
  const handleChange = useCallback(
    (event: NativeSyntheticEvent<{ text: string }>) => {
      onChangeText?.(event.nativeEvent.text);
    },
    [onChangeText],
  );

  return (
    <NativeScratchEditorView
      text={initialText}
      placeholder={placeholder}
      fontSize={fontSize}
      fontFamily={fontFamily}
      lineHeight={lineHeight}
      textInsetHorizontal={textInsetHorizontal}
      textInsetVertical={textInsetVertical}
      contentMaxWidth={contentMaxWidth}
      editable={editable}
      darkMode={darkMode}
      textColor={textColor}
      insertionPointColor={insertionPointColor}
      selectionBackgroundColor={selectionBackgroundColor}
      placeholderColor={placeholderColor}
      onChange={handleChange}
      style={style}
    />
  );
}

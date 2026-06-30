import React, { useCallback } from 'react';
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
  lineHeight?: number;
  textInsetHorizontal?: number;
  textInsetVertical?: number;
  editable?: boolean;
  markdownPreview?: boolean;
  darkMode?: boolean;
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
  lineHeight?: number;
  textInsetHorizontal?: number;
  textInsetVertical?: number;
  editable?: boolean;
  markdownPreview?: boolean;
  darkMode?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function NativeScratchEditor({
  text,
  onChangeText,
  placeholder,
  fontSize = 16,
  lineHeight = 25,
  textInsetHorizontal = 44,
  textInsetVertical = 30,
  editable = true,
  markdownPreview = false,
  darkMode = false,
  style,
}: NativeScratchEditorProps) {
  const handleChange = useCallback(
    (event: NativeSyntheticEvent<{ text: string }>) => {
      onChangeText?.(event.nativeEvent.text);
    },
    [onChangeText],
  );

  return (
    <NativeScratchEditorView
      text={text}
      placeholder={placeholder}
      fontSize={fontSize}
      lineHeight={lineHeight}
      textInsetHorizontal={textInsetHorizontal}
      textInsetVertical={textInsetVertical}
      editable={editable}
      markdownPreview={markdownPreview}
      darkMode={darkMode}
      onChange={handleChange}
      style={style}
    />
  );
}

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
      onChange={handleChange}
      style={style}
    />
  );
}

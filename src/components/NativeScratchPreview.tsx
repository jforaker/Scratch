import React from 'react';
import {
  requireNativeComponent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface NativeScratchPreviewNativeProps {
  text: string;
  fontSize?: number;
  lineHeight?: number;
  textInsetHorizontal?: number;
  textInsetVertical?: number;
  contentMaxWidth?: number;
  darkMode?: boolean;
  style?: StyleProp<ViewStyle>;
}

const NativeScratchPreviewView =
  requireNativeComponent<NativeScratchPreviewNativeProps>(
    'NativeScratchPreview',
  );

interface NativeScratchPreviewProps {
  text: string;
  fontSize?: number;
  lineHeight?: number;
  textInsetHorizontal?: number;
  textInsetVertical?: number;
  contentMaxWidth?: number;
  darkMode?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function NativeScratchPreview({
  text,
  fontSize = 16,
  lineHeight = 25,
  textInsetHorizontal = 44,
  textInsetVertical = 16,
  contentMaxWidth = 0,
  darkMode = false,
  style,
}: NativeScratchPreviewProps) {
  return (
    <NativeScratchPreviewView
      text={text}
      fontSize={fontSize}
      lineHeight={lineHeight}
      textInsetHorizontal={textInsetHorizontal}
      textInsetVertical={textInsetVertical}
      contentMaxWidth={contentMaxWidth}
      darkMode={darkMode}
      style={style}
    />
  );
}

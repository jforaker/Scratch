import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  findNodeHandle,
  requireNativeComponent,
  UIManager,
  type HostComponent,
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
  spellChecking?: boolean;
  darkMode?: boolean;
  textColor?: string;
  insertionPointColor?: string;
  selectionBackgroundColor?: string;
  placeholderColor?: string;
  onChange?: (event: NativeSyntheticEvent<{ text: string }>) => void;
  onSpellCheckingChange?: (
    event: NativeSyntheticEvent<{ enabled: boolean }>,
  ) => void;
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
  spellChecking?: boolean;
  darkMode?: boolean;
  textColor?: string;
  insertionPointColor?: string;
  selectionBackgroundColor?: string;
  placeholderColor?: string;
  onSpellCheckingChange?: (enabled: boolean) => void;
  style?: StyleProp<ViewStyle>;
}

export interface NativeScratchEditorHandle {
  focus: () => void;
}

const NativeScratchEditor = forwardRef<
  NativeScratchEditorHandle,
  NativeScratchEditorProps
>(function NativeScratchEditor(
  {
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
    spellChecking = false,
    darkMode = false,
    textColor,
    insertionPointColor,
    selectionBackgroundColor,
    placeholderColor,
    onSpellCheckingChange,
    style,
  },
  ref,
) {
  const [initialText] = useState(text);
  const nativeViewRef =
    useRef<React.ComponentRef<HostComponent<NativeScratchEditorNativeProps>>>(
      null,
    );

  useImperativeHandle(ref, () => ({
    focus: () => {
      const nodeHandle = findNodeHandle(nativeViewRef.current);

      if (nodeHandle != null) {
        UIManager.dispatchViewManagerCommand(nodeHandle, 'focus', []);
      }
    },
  }));

  const handleChange = useCallback(
    (event: NativeSyntheticEvent<{ text: string }>) => {
      onChangeText?.(event.nativeEvent.text);
    },
    [onChangeText],
  );

  const handleSpellCheckingChange = useCallback(
    (event: NativeSyntheticEvent<{ enabled: boolean }>) => {
      onSpellCheckingChange?.(event.nativeEvent.enabled);
    },
    [onSpellCheckingChange],
  );

  return (
    <NativeScratchEditorView
      ref={nativeViewRef}
      text={initialText}
      placeholder={placeholder}
      fontSize={fontSize}
      fontFamily={fontFamily}
      lineHeight={lineHeight}
      textInsetHorizontal={textInsetHorizontal}
      textInsetVertical={textInsetVertical}
      contentMaxWidth={contentMaxWidth}
      editable={editable}
      spellChecking={spellChecking}
      darkMode={darkMode}
      textColor={textColor}
      insertionPointColor={insertionPointColor}
      selectionBackgroundColor={selectionBackgroundColor}
      placeholderColor={placeholderColor}
      onChange={handleChange}
      onSpellCheckingChange={handleSpellCheckingChange}
      style={style}
    />
  );
});

export default NativeScratchEditor;

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();

  return {
    getItem: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      store.delete(key);
      return Promise.resolve();
    }),
  };
});

jest.mock('react-native-unistyles', () => {
  const { lightTheme } = require('../src/constants/theme');

  return {
    UnistylesRegistry: {
      addThemes: jest.fn(),
      addConfig: jest.fn(),
    },
    UnistylesRuntime: {
      setTheme: jest.fn(),
    },
    createStyleSheet: (stylesheet: unknown) => stylesheet,
    useStyles: (stylesheet: (theme: typeof lightTheme) => object) => ({
      styles: stylesheet(lightTheme),
      theme: lightTheme,
    }),
  };
});

jest.mock('../src/components/NativeScratchEditor', () => {
  const ReactModule = require('react');
  const { TextInput } = require('react-native');

  return function MockNativeScratchEditor({
    text,
    onChangeText,
    placeholder,
    style,
  }: {
    text: string;
    onChangeText?: (value: string) => void;
    placeholder?: string;
    style?: object;
  }) {
    return ReactModule.createElement(TextInput, {
      value: text,
      onChangeText,
      placeholder,
      style,
    });
  };
});

jest.mock('../src/components/NativeScratchPreview', () => {
  const ReactModule = require('react');
  const { Text } = require('react-native');

  return function MockNativeScratchPreview({
    text,
    style,
  }: {
    text: string;
    style?: object;
  }) {
    return ReactModule.createElement(Text, { style }, text);
  };
});

jest.mock('react-native-input-spinner', () => {
  const ReactModule = require('react');
  const { TextInput } = require('react-native');

  return function MockInputSpinner({
    value,
    onChange,
    style,
  }: {
    value: number;
    onChange?: (value: number) => void;
    style?: object;
  }) {
    return ReactModule.createElement(TextInput, {
      value: String(value),
      onChangeText: (nextValue: string) => onChange?.(Number(nextValue)),
      style,
    });
  };
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});

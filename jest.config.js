module.exports = {
  preset: 'react-native',
  moduleNameMapper: {
    '^react-native-reanimated$': '<rootDir>/__mocks__/react-native-reanimated.js',
    '\\.(ttf)$': '<rootDir>/__mocks__/fileMock.js',
  },
};

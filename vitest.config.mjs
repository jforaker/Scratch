import path from 'node:path';
import { defineConfig } from 'vitest/config';

const root = process.cwd();

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    // The app render smoke test imports the native shell. Keep this runner on
    // pure logic and modules that only need NativeModules.
    include: ['__tests__/**/*.test.ts'],
    alias: {
      'react-native': path.join(root, 'src/test/reactNativeMock.ts'),
      // The published package imports extensionless ESM, which Vite will not
      // resolve. Tests only need the in-memory store the Jest setup already used.
      '@react-native-async-storage/async-storage': path.join(
        root,
        '__mocks__/async-storage.js',
      ),
    },
  },
});

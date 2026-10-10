// Stand-in for react-native so unit tests can import modules that touch
// NativeModules without loading the real native runtime.
export const NativeModules: Record<string, unknown> = {};

export const Platform = {
  OS: 'macos',
  select: (specifics: Record<string, unknown>) =>
    specifics.macos ?? specifics.native ?? specifics.default,
};

export const StyleSheet = {
  create: <T>(styles: T) => styles,
  hairlineWidth: 0.5,
};

export const TurboModuleRegistry = {
  get: () => null,
  getEnforcing: () => {
    throw new Error('Native module is not available in unit tests');
  },
};

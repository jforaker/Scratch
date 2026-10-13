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

export const View = 'View';
export const Text = 'Text';

type AnimationEnd = (result: { finished: boolean }) => void;

class AnimatedValue {
  constructor(public value: number) {}

  setValue(value: number) {
    this.value = value;
  }
}

export const Animated = {
  Value: AnimatedValue,
  Text: 'Animated.Text',
  timing(value: AnimatedValue, config: { toValue: number }) {
    return {
      start(callback?: AnimationEnd) {
        value.setValue(config.toValue);
        callback?.({ finished: true });
      },
      stop() {},
      reset() {},
    };
  },
  parallel(
    animations: Array<{
      start: (callback?: AnimationEnd) => void;
      stop: () => void;
    }>,
  ) {
    return {
      start(callback?: AnimationEnd) {
        let remaining = animations.length;
        let settled = false;

        if (remaining === 0) {
          callback?.({ finished: true });
          return;
        }

        for (const animation of animations) {
          animation.start((result) => {
            if (settled) return;

            if (!result.finished) {
              settled = true;
              callback?.({ finished: false });
              return;
            }

            remaining -= 1;
            if (remaining === 0) {
              settled = true;
              callback?.({ finished: true });
            }
          });
        }
      },
      stop() {
        for (const animation of animations) animation.stop();
      },
      reset() {},
    };
  },
};

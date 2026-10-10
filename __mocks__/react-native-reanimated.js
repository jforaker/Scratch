const { Animated, Easing } = require('react-native');

module.exports = {
  __esModule: true,
  default: Animated,
  Easing,
  useAnimatedStyle: (updater) => updater(),
  useSharedValue: (value) => ({ value }),
  withTiming: (value) => value,
};

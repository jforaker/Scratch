// In-memory stand-in for AsyncStorage. The package ships ESM only, which the
// react-native jest preset does not transform.
const store = new Map();

module.exports = {
  __esModule: true,
  default: {
    getItem: async (key) => (store.has(key) ? store.get(key) : null),
    setItem: async (key, value) => {
      store.set(key, String(value));
    },
    removeItem: async (key) => {
      store.delete(key);
    },
    clear: async () => {
      store.clear();
    },
  },
};

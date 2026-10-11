// In-memory stand-in for AsyncStorage. The package ships ESM only, which the
// react-native jest preset does not transform.
const store = new Map();

const api = {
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
};

// Jest reads `.default` when `__esModule` is set. Vitest uses `module.exports`
// itself as the default import, so the methods have to live on both.
module.exports = api;
module.exports.__esModule = true;
module.exports.default = api;

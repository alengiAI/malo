// The device database is not available in tests, so settings are kept in memory.
jest.mock('expo-sqlite/localStorage/install', () => {
  const kept = new Map();
  globalThis.localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, String(value)),
    removeItem: (key) => kept.delete(key),
  };
  return {};
});

// Maps are drawn by the phone, so tests only need something in their place.
jest.mock('react-native-maps', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View, Marker: View, Circle: View };
});

// Short pop-up messages are drawn over the app and carry no behaviour to test.
jest.mock('sonner-native', () => ({ __esModule: true, Toaster: () => null, toast: jest.fn() }));

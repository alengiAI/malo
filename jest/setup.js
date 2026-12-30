// The device database is not available in tests.
jest.mock('expo-sqlite/localStorage/install', () => ({}));

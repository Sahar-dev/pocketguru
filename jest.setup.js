import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('@notifee/react-native', () => ({
  EventType: { PRESS: 'PRESS' },
  AndroidImportance: { HIGH: 5 },
  createChannel: jest.fn(() => Promise.resolve()),
  onForegroundEvent: jest.fn(() => jest.fn()),
  displayNotification: jest.fn(() => Promise.resolve())
}));
jest.mock('react-native-geolocation-service', () => ({
  getCurrentPosition: jest.fn(success =>
    success({ coords: { latitude: 0, longitude: 0, accuracy: 0 } })
  ),
  watchPosition: jest.fn(),
  clearWatch: jest.fn(),
  stopObserving: jest.fn()
}));
jest.mock('react-native-permissions', () => ({
  request: jest.fn(() => Promise.resolve('granted')),
  PERMISSIONS: {
    IOS: { LOCATION_WHEN_IN_USE: 'LOCATION_WHEN_IN_USE' },
    ANDROID: { ACCESS_FINE_LOCATION: 'ACCESS_FINE_LOCATION' }
  },
  RESULTS: { GRANTED: 'granted' }
}));
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(() =>
    Promise.resolve({
      didCancel: true
    })
  )
}));
jest.mock('@react-native-ml-kit/text-recognition', () => ({
  recognize: jest.fn(() => Promise.resolve({ text: '' }))
}));
jest.mock('react-native-config', () => ({
  GOLD_API_BASE_URL: 'https://mock-gold-api',
  GOLD_API_KEY: 'test-key'
}));
jest.mock('react-native-fs', () => ({
  DocumentDirectoryPath: '/mock',
  writeFile: jest.fn(() => Promise.resolve())
}));
jest.mock('react-native-share', () => ({
  open: jest.fn(() => Promise.resolve())
}));
jest.mock('react-native-html-to-pdf', () => ({
  generatePDF: jest.fn(() => Promise.resolve({ filePath: '/mock/file.pdf' }))
}));
jest.mock('react-native-background-fetch', () => ({
  configure: jest.fn(() => Promise.resolve()),
  scheduleTask: jest.fn(() => Promise.resolve()),
  finish: jest.fn(),
  start: jest.fn(() => Promise.resolve()),
  stop: jest.fn(() => Promise.resolve()),
  registerHeadlessTask: jest.fn()
}));
jest.mock('react-native-sqlite-storage', () => {
  const mockResult = {
    rowsAffected: 0,
    rows: {
      length: 0,
      item: () => undefined
    }
  };
  const mockDb = {
    executeSql: jest.fn(() => Promise.resolve([mockResult])),
    close: jest.fn(() => Promise.resolve())
  };
  return {
    enablePromise: jest.fn(),
    openDatabase: jest.fn(() => Promise.resolve(mockDb))
  };
});
const createIconMock = () => {
  const MockIcon = () => null;
  MockIcon.loadFont = jest.fn();
  return MockIcon;
};
jest.mock('react-native-vector-icons/Feather', () => createIconMock());
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => createIconMock());
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const SafeAreaProvider = ({ children }) => children;
  const SafeAreaView = ({ children }) => children;
  return {
    SafeAreaProvider,
    SafeAreaView,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    NativeSafeAreaProvider: SafeAreaProvider,
    initialWindowMetrics: {
      frame: { x: 0, y: 0, width: 0, height: 0 },
      insets: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  };
});

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true }))
}));

jest.mock(
  '@react-native-async-storage/async-storage',
  () => require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

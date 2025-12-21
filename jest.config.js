const path = require('path');

module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^react-native-get-random-values$': path.resolve(__dirname, '__mocks__/react-native-get-random-values.js'),
    '^uuid$': path.resolve(__dirname, '__mocks__/uuid.js')
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-get-random-values|react-native-vector-icons|victory-native|victory-.*|@react-native-community)/)'
  ]
};

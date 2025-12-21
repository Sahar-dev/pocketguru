module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: {
          '@': './src',
          '@components': './src/components',
          '@screens': './src/screens',
          '@services': './src/services',
          '@storage': './src/storage',
          '@hooks': './src/hooks',
          '@theme': './src/theme',
          '@data': './src/data'
        }
      }
    ],
    'react-native-reanimated/plugin'
  ]
};

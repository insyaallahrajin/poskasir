module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['module-resolver', {
      root: ['./src'],
      alias: {
        '@': './src',
        '@screens': './src/screens',
        '@components': './src/components',
        '@stores': './src/stores',
        '@services': './src/services',
        '@hooks': './src/hooks',
        '@types': './src/types',
        '@utils': './src/utils',
        '@navigation': './src/navigation',
      },
    }],
    'react-native-reanimated/plugin',
  ],
};
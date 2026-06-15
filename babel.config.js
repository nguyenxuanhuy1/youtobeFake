module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Reanimated 4 (SDK 54): plugin đã chuyển sang react-native-worklets
    plugins: ['react-native-worklets/plugin'],
  };
};

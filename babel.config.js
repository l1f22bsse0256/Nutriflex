module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // worklets + reanimated plugins are added automatically by babel-preset-expo
  };
};

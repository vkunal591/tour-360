const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const config = {
  watchFolders: [path.resolve(__dirname, '../tour360-shared-contracts')],
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Honor package.json `exports` field with proper resolution conditions.
// Privy's js-sdk-core uses jose, which has node/browser/react-native entry points.
// Without this, Metro picks the node entry point and fails on `crypto` import.
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_conditionNames = ['react-native', 'browser', 'require'];

module.exports = config;
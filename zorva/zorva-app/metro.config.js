const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The desktop sandbox blocks Metro child-process workers on this machine.
// Running a single in-process worker keeps Expo Go bundling reliably.
config.maxWorkers = 1;
config.transformer.unstable_workerThreads = false;
config.watcher.unstable_workerThreads = false;

module.exports = config;

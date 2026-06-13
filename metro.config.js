const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Lower memory use on Windows — prevents jest-worker OOM during first bundle
config.maxWorkers = 1;

module.exports = config;

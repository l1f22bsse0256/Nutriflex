'use strict';

const { spawn } = require('child_process');
const path = require('path');
const { DEFAULT_EXPO_PORT, freePort } = require('./expo-port-utils.cjs');

const extraArgs = process.argv.slice(2);

freePort(DEFAULT_EXPO_PORT);
console.log(`Starting Expo on ${DEFAULT_EXPO_PORT}...`);

const expoCli = path.join(process.cwd(), 'node_modules', 'expo', 'bin', 'cli');
const env = {
  ...process.env,
  NODE_OPTIONS: process.env.NODE_OPTIONS || '--max-old-space-size=8192',
  EXPO_METRO_MAX_WORKERS: process.env.EXPO_METRO_MAX_WORKERS || '1',
};

const child = spawn(
  process.execPath,
  [expoCli, 'start', '--port', String(DEFAULT_EXPO_PORT), ...extraArgs],
  { stdio: 'inherit', env, cwd: process.cwd(), windowsHide: false },
);

child.on('error', (err) => {
  console.error('Failed to start Expo:', err.message);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});

process.on('SIGINT', () => child.kill('SIGINT'));
process.on('SIGTERM', () => child.kill('SIGTERM'));

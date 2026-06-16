'use strict';

const { spawn } = require('child_process');
const path = require('path');
const { freePort, findListeningPids, DEFAULT_EXPO_PORT } = require('./expo-port-utils.cjs');

const PORT = DEFAULT_EXPO_PORT;
const blockerScript = path.join(__dirname, 'block-port-8081.cjs');

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exit(1);
}

function pass(msg) {
  console.log(`PASS: ${msg}`);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  console.log('=== Expo port 8081 startup test ===\n');

  const blocker = spawn(process.execPath, [blockerScript], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });

  let ready = false;
  blocker.stdout.on('data', (chunk) => {
    if (String(chunk).includes('READY')) ready = true;
  });

  for (let i = 0; i < 20 && !ready; i += 1) {
    await wait(100);
  }
  if (!ready) fail('Blocker failed to bind port 8081');

  pass(`Simulated process occupying port ${PORT} (blocker PID ${blocker.pid})`);

  const before = findListeningPids(PORT);
  if (before.size === 0) fail('Expected a listener on 8081 before freePort');
  pass(`Detected ${before.size} listener(s) on ${PORT}`);

  const result = freePort(PORT);
  if (result.wasFree) fail('freePort reported port was already free');
  pass(`Killed ${result.freed.length} process(es) on ${PORT}`);

  await wait(500);

  const after = findListeningPids(PORT);
  if (after.size > 0) fail(`Port ${PORT} still occupied: PIDs ${[...after].join(', ')}`);
  pass(`Port ${PORT} is free after automatic kill`);

  console.log('\nSTATUS: PASS');
  process.exit(0);
})().catch((err) => {
  fail(err.message);
});

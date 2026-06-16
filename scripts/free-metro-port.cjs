'use strict';

const { freePort } = require('./expo-port-utils.cjs');

const ports = (process.env.METRO_PORTS || '8081,8082')
  .split(',')
  .map((p) => parseInt(p.trim(), 10))
  .filter((p) => Number.isFinite(p) && p > 0);

for (const port of ports) {
  freePort(port);
}

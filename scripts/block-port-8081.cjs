'use strict';

const http = require('http');
const { DEFAULT_EXPO_PORT } = require('./expo-port-utils.cjs');

http
  .createServer((_req, res) => {
    res.writeHead(200);
    res.end('blocker');
  })
  .listen(DEFAULT_EXPO_PORT, '127.0.0.1', () => {
    console.log('READY');
  });

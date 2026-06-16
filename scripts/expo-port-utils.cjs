'use strict';

const { execSync } = require('child_process');

const DEFAULT_EXPO_PORT = 8081;

function findListeningPids(port) {
  const isWin = process.platform === 'win32';
  try {
    if (isWin) {
      const out = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
      const pids = new Set();
      for (const line of out.split(/\r?\n/)) {
        if (!line.includes('LISTENING')) continue;
        const pid = line.trim().split(/\s+/).pop();
        if (pid && /^\d+$/.test(pid) && pid !== '0') pids.add(pid);
      }
      return pids;
    }
    const out = execSync(`lsof -ti :${port} -sTCP:LISTEN`, { encoding: 'utf8' });
    return new Set(
      out
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    );
  } catch {
    return new Set();
  }
}

function killPid(pid) {
  const isWin = process.platform === 'win32';
  try {
    if (isWin) {
      execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
    } else {
      execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
    }
    return true;
  } catch {
    return false;
  }
}

function waitForPortRelease(ms = 1000) {
  if (process.platform === 'win32') {
    try {
      execSync(`timeout /t ${Math.ceil(ms / 1000)} /nobreak >nul`, {
        stdio: 'ignore',
        shell: true,
      });
    } catch {
      /* ignore */
    }
    return;
  }
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* spin */
  }
}

/**
 * Free a TCP port by terminating listening processes.
 * @returns {{ freed: string[], port: number, wasFree: boolean }}
 */
function freePort(port = DEFAULT_EXPO_PORT) {
  console.log(`Checking port ${port}...`);
  const pids = findListeningPids(port);
  if (pids.size === 0) {
    console.log(`Port ${port} is free`);
    return { freed: [], port, wasFree: true };
  }

  console.log(`Killing process on ${port}...`);
  const freed = [];
  for (const pid of pids) {
    if (killPid(pid)) {
      freed.push(pid);
      console.log(`  Stopped PID ${pid}`);
    }
  }
  if (freed.length) waitForPortRelease(1000);
  return { freed, port, wasFree: false };
}

module.exports = { DEFAULT_EXPO_PORT, findListeningPids, freePort };

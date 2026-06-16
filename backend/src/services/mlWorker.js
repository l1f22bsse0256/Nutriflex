import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.join(__dirname, '..', '..');
const WORKER_SCRIPT = path.join(BACKEND_ROOT, 'ml', 'inference_worker.py');
const MODEL_PATH = path.join(BACKEND_ROOT, 'models', 'workout_mo.joblib');

const PYTHON_CANDIDATES = [
  process.env.PYTHON_PATH,
  process.env.PYTHON,
  path.join(BACKEND_ROOT, '..', '.venv', 'Scripts', 'python.exe'),
  path.join(BACKEND_ROOT, '..', '.venv', 'bin', 'python'),
  path.join('E:', 'Nutriflex', '.venv', 'Scripts', 'python.exe'),
  'python',
  'python3',
  'py',
].filter(Boolean);

let worker = null;
let ready = false;
let initPromise = null;
let nextId = 1;
const pending = new Map();

function resolvePython() {
  for (const cmd of PYTHON_CANDIDATES) {
    if (cmd.includes(path.sep) && !fs.existsSync(cmd)) continue;
    try {
      const args = path.basename(String(cmd).toLowerCase()) === 'py' ? ['-3', '--version'] : ['--version'];
      execFileSync(cmd, args, { stdio: 'pipe', timeout: 5000 });
      return cmd;
    } catch {
      /* try next */
    }
  }
  throw new Error(
    'Python not found for ML worker. Set PYTHON_PATH and run: cd backend && npm run train-ml',
  );
}

export function isWorkoutModelAvailable() {
  return fs.existsSync(MODEL_PATH);
}

export function isMlWorkerReady() {
  return ready;
}

export function initMlWorker() {
  if (initPromise) return initPromise;
  if (!isWorkoutModelAvailable()) {
    initPromise = Promise.reject(
      new Error(`Workout ML model missing at ${MODEL_PATH}. Run: cd backend && npm run train-ml`),
    );
    return initPromise;
  }

  initPromise = new Promise((resolve, reject) => {
    const python = resolvePython();
    const args =
      path.basename(String(python).toLowerCase()) === 'py' ? ['-3', WORKER_SCRIPT] : [WORKER_SCRIPT];

    worker = spawn(python, args, {
      cwd: BACKEND_ROOT,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: process.env,
    });

    const rl = readline.createInterface({ input: worker.stdout });
    const timeout = setTimeout(() => {
      reject(new Error('ML worker startup timed out (30s)'));
    }, 30000);

    rl.on('line', (line) => {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        return;
      }

      if (msg.ready) {
        clearTimeout(timeout);
        ready = true;
        console.log('ML inference worker ready (model loaded once at startup)');
        resolve();
        return;
      }

      if (msg.id != null && pending.has(msg.id)) {
        const { resolve: res, reject: rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error));
        else res(msg);
      }
    });

    worker.stderr.on('data', (chunk) => {
      const text = String(chunk).trim();
      if (text) console.warn('[ml-worker]', text);
    });

    worker.on('error', (err) => {
      ready = false;
      reject(err);
    });

    worker.on('exit', (code) => {
      ready = false;
      initPromise = null;
      console.error(`ML worker exited with code ${code}`);
      for (const [, { reject: rej }] of pending) {
        rej(new Error('ML worker process exited'));
      }
      pending.clear();
    });
  });

  return initPromise;
}

export function predictWorkoutMl(features) {
  if (!ready) {
    throw new Error('ML worker not ready. Server must call initMlWorker() at startup.');
  }

  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    const payload = JSON.stringify({ id, payload: features }) + '\n';
    worker.stdin.write(payload, (err) => {
      if (err) {
        pending.delete(id);
        reject(err);
      }
    });

    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error('ML inference timed out (20s)'));
      }
    }, 20000);
  });
}

export async function shutdownMlWorker() {
  if (worker && !worker.killed) {
    worker.kill();
    worker = null;
    ready = false;
    initPromise = null;
  }
}

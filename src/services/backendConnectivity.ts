type Listener = (online: boolean) => void;

let online = true;
let lastProbeAt = 0;
let lastWarnAt = 0;
const listeners = new Set<Listener>();

export function isBackendOnline(): boolean {
  return online;
}

export function setBackendOnline(value: boolean) {
  if (online === value) return;
  online = value;
  for (const fn of listeners) fn(online);
}

export function subscribeBackendOnline(fn: Listener): () => void {
  listeners.add(fn);
  fn(online);
  return () => listeners.delete(fn);
}

/** Throttle repeated console warnings (once per minute). */
export function warnBackendOnce(message: string) {
  const now = Date.now();
  if (now - lastWarnAt < 60_000) return;
  lastWarnAt = now;
  console.warn(message);
}

export function shouldProbeBackend(): boolean {
  return Date.now() - lastProbeAt > 5_000;
}

export function markBackendProbed() {
  lastProbeAt = Date.now();
}

export async function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Exponential backoff delays for sync retries (ms). */
export const SYNC_BACKOFF_MS = [0, 1_500, 4_000, 10_000];

/**
 * Frees port 3001 on Windows when a stale NutriFlex node process is blocking npm start.
 */
import { execSync } from 'child_process';

const PORT = process.env.PORT || 3001;

try {
  const out = execSync(`netstat -ano | findstr :${PORT}`, { encoding: 'utf8' });
  const pids = new Set();
  for (const line of out.split('\n')) {
    if (!line.includes('LISTENING')) continue;
    const pid = line.trim().split(/\s+/).pop();
    if (pid && pid !== '0') pids.add(pid);
  }
  for (const pid of pids) {
    try {
      execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
      console.log(`Freed port ${PORT} (stopped PID ${pid})`);
    } catch {
      /* already gone */
    }
  }
  if (pids.size === 0) console.log(`Port ${PORT} is free`);
} catch {
  console.log(`Port ${PORT} is free`);
}

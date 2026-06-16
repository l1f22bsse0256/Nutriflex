/**
 * Cross-platform ML training launcher — finds Python and runs train_workout_model.py
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const backendRoot = path.join(__dirname, '..');
const trainScript = path.join(backendRoot, 'ml', 'train_workout_model.py');

const candidates = [
  process.env.PYTHON_PATH,
  path.join(backendRoot, '..', '.venv', 'Scripts', 'python.exe'),
  path.join(backendRoot, '..', '.venv', 'bin', 'python'),
  path.join('E:', 'Nutriflex', '.venv', 'Scripts', 'python.exe'),
  'python',
  'python3',
  'py',
].filter(Boolean);

function resolvePython() {
  for (const cmd of candidates) {
    if (cmd.includes(path.sep) && !fs.existsSync(cmd)) continue;
    try {
      const args = path.basename(cmd).toLowerCase() === 'py' ? ['-3', '--version'] : ['--version'];
      execFileSync(cmd, args, { stdio: 'pipe', timeout: 8000 });
      return { cmd, args: path.basename(cmd).toLowerCase() === 'py' ? ['-3', trainScript] : [trainScript] };
    } catch {
      /* next */
    }
  }
  console.error('Python not found. Install Python 3 and run: pip install -r ml/requirements.txt');
  process.exit(1);
}

const { cmd, args } = resolvePython();
console.log(`Using Python: ${cmd}`);
execFileSync(cmd, args, { stdio: 'inherit', cwd: backendRoot });

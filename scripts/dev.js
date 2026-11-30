const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

function runProcess(name, args, cwd, color) {
  const proc = spawn('npm', args, {
    cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    env: process.env,
  });

  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  proc.stdout.on('data', (chunk) => {
    const lines = chunk.toString().split('\n');
    lines.forEach((line, idx) => {
      if (idx === lines.length - 1 && line === '') return;
      process.stdout.write(`${prefix}${line}\n`);
    });
  });

  proc.stderr.on('data', (chunk) => {
    const lines = chunk.toString().split('\n');
    lines.forEach((line, idx) => {
      if (idx === lines.length - 1 && line === '') return;
      process.stderr.write(`${prefix}${line}\n`);
    });
  });

  return proc;
}

const serverProc = runProcess('server', ['run', 'dev'], path.join(rootDir, 'server'), '36');
const clientProc = runProcess('client', ['run', 'dev'], path.join(rootDir, 'client'), '32');

function shutdown() {
  serverProc.kill('SIGTERM');
  clientProc.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

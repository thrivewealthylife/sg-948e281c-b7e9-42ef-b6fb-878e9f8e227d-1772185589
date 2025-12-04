const { spawn } = require('child_process');

// Filter out incompatible flags that Next.js 16 doesn't support
const args = process.argv.slice(2).filter(arg => arg !== '--quiet');

console.log('[Safe Lint Wrapper] Starting...');
console.log('[Safe Lint Wrapper] Original args:', process.argv.slice(2).join(' '));
console.log('[Safe Lint Wrapper] Filtered args:', args.join(' '));
console.log('[Safe Lint Wrapper] Command: npx next lint', args.join(' '));

const child = spawn('npx', ['next', 'lint', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32'
});

child.on('error', (error) => {
  console.error('[Safe Lint Wrapper] Spawn error:', error);
  process.exit(1);
});

child.on('exit', (code) => {
  console.log('[Safe Lint Wrapper] Process exited with code:', code);
  process.exit(code || 0);
});

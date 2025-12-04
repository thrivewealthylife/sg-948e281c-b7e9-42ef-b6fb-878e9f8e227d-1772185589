const { spawn } = require('child_process');

// Filter out incompatible flags that Next.js 16 doesn't support
const args = process.argv.slice(2).filter(arg => arg !== '--quiet');

console.log('[Safe Lint] Running Next.js lint...');
console.log('[Safe Lint] Filtered args:', args.join(' '));

const child = spawn('npx', ['next', 'lint', ...args], {
  stdio: 'inherit',
  shell: true
});

child.on('error', (error) => {
  console.error('[Safe Lint] Error:', error);
  process.exit(1);
});

child.on('exit', (code) => {
  console.log('[Safe Lint] Lint completed with code:', code);
  process.exit(code || 0);
});

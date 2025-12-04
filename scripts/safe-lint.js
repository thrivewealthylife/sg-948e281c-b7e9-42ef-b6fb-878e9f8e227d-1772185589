const { spawn } = require('child_process');

// Filter out incompatible flags
const args = process.argv.slice(2).filter(arg => arg !== '--quiet');

console.log('Running safe lint wrapper...');
console.log('Command: next lint ' + args.join(' '));

const child = spawn('npx', ['next', 'lint', ...args], {
  stdio: 'inherit',
  shell: true
});

child.on('exit', (code) => {
  process.exit(code || 0);
});

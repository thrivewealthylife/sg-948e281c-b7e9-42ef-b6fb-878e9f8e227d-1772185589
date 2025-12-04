#!/usr/bin/env node

const { spawn } = require('child_process');

// Filter out the --quiet flag that Next.js 16 doesn't support
const args = process.argv.slice(2).filter(arg => arg !== '--quiet');

// Run next lint with the filtered arguments
const child = spawn('npx', ['next', 'lint', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32'
});

child.on('error', (error) => {
  console.error('Error running lint:', error);
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code || 0);
});

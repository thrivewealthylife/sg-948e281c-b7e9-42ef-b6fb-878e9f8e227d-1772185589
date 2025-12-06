#!/usr/bin/env node

/**
 * Safe Lint Script
 * 
 * This script runs Next.js linting and filters out unsupported flags
 * like --quiet which cause errors in Next.js 16
 */

const { execSync } = require('child_process');

try {
  console.log('Running Next.js lint...\n');
  
  // Filter out any --quiet flags from process.argv
  // The error checking tool may pass these automatically
  const args = process.argv.slice(2).filter(arg => arg !== '--quiet');
  
  // Build the command with filtered args
  const command = args.length > 0 
    ? `next lint ${args.join(' ')}`
    : 'next lint --fix';
  
  console.log(`Executing: ${command}\n`);
  
  execSync(command, {
    stdio: 'inherit',
    cwd: process.cwd()
  });
  
  console.log('\n✅ Linting completed successfully!');
  process.exit(0);
} catch (error) {
  console.error('\n❌ Linting found errors that need to be fixed.');
  process.exit(1);
}
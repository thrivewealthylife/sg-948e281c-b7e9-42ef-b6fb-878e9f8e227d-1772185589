#!/usr/bin/env node

/**
 * Safe Lint Script
 * 
 * Runs Next.js linting while filtering out unsupported flags like --quiet and --fix
 * which cause errors in Next.js 16.
 */

const { execSync } = require('child_process');

try {
  console.log('Running Next.js lint (safe mode)...\n');
  
  // Get arguments from command line
  const args = process.argv.slice(2);
  
  // Filter out flags that Next.js 16 doesn't support
  const unsupportedFlags = ['--quiet', '-q', '--fix'];
  const filteredArgs = args.filter(arg => !unsupportedFlags.includes(arg));
  
  // Build the lint command with only supported flags
  const lintCommand = filteredArgs.length > 0 
    ? `next lint ${filteredArgs.join(' ')}`
    : 'next lint';
  
  console.log(`Command: ${lintCommand}\n`);
  
  // Execute the lint command
  execSync(lintCommand, {
    stdio: 'inherit',
    cwd: process.cwd()
  });
  
  console.log('\n✅ Linting completed successfully');
  process.exit(0);
  
} catch (error) {
  console.error('\n❌ Linting errors detected');
  process.exit(1);
}
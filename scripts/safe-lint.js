#!/usr/bin/env node

/**
 * Safe Lint Script
 * 
 * This script runs Next.js linting and filters out unsupported flags
 * like --quiet which cause errors in Next.js 16
 */

const { execSync } = require('child_process');

try {
  console.log('Running Next.js lint (filtering unsupported flags)...\n');
  
  // Get all arguments passed to this script
  const args = process.argv.slice(2);
  
  // Filter out problematic flags that Next.js 16 doesn't support
  const filteredArgs = args.filter(arg => {
    return arg !== '--quiet' && arg !== '-q';
  });
  
  // If no args provided or only problematic flags were passed, use default
  const command = filteredArgs.length > 0 
    ? `next lint ${filteredArgs.join(' ')}`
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
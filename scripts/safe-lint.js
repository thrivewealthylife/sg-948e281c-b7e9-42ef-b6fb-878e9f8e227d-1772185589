#!/usr/bin/env node

/**
 * Safe Lint Script
 * 
 * This script runs Next.js linting without the --quiet flag
 * which is not supported in some versions of Next.js
 */

const { execSync } = require('child_process');

try {
  console.log('Running Next.js lint...\n');
  
  // Run next lint without the --quiet flag
  execSync('next lint --fix', {
    stdio: 'inherit',
    cwd: process.cwd()
  });
  
  console.log('\n✅ Linting completed successfully!');
  process.exit(0);
} catch (error) {
  console.error('\n❌ Linting found errors that need to be fixed.');
  process.exit(1);
}
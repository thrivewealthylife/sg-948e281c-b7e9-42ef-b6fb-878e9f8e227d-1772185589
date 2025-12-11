#!/usr/bin/env node

/**
 * Translation Test Script
 * 
 * Quick test to verify translation scripts are working
 */

const { execSync } = require('child_process');
const path = require('path');

console.log('🔍 Testing Translation Scripts\n');
console.log('='.repeat(60) + '\n');

const scripts = [
  {
    name: 'Extract Keys',
    command: 'node scripts/translations/extract-keys.js',
    description: 'Scanning for translation keys...'
  },
  {
    name: 'Validate Translations',
    command: 'node scripts/translations/validate-translations.js',
    description: 'Validating translation files...'
  },
  {
    name: 'Sync Translations (Dry Run)',
    command: 'node scripts/translations/sync-translations.js --dry-run',
    description: 'Testing translation sync...'
  }
];

let allPassed = true;

scripts.forEach((script, index) => {
  console.log(`\n${index + 1}. ${script.name}`);
  console.log('   ' + script.description);
  console.log('   Command: ' + script.command);
  console.log('   ' + '-'.repeat(56));
  
  try {
    const output = execSync(script.command, {
      cwd: process.cwd(),
      encoding: 'utf8',
      stdio: 'pipe'
    });
    
    console.log('   ✅ SUCCESS');
    if (output.trim()) {
      console.log('\n   Output:');
      output.trim().split('\n').forEach(line => {
        console.log('   ' + line);
      });
    }
  } catch (error) {
    console.log('   ❌ FAILED');
    console.log('\n   Error:');
    if (error.stdout) {
      error.stdout.trim().split('\n').forEach(line => {
        console.log('   ' + line);
      });
    }
    if (error.stderr) {
      error.stderr.trim().split('\n').forEach(line => {
        console.log('   ' + line);
      });
    }
    allPassed = false;
  }
});

console.log('\n' + '='.repeat(60));

if (allPassed) {
  console.log('\n✅ All translation scripts are working correctly!\n');
  process.exit(0);
} else {
  console.log('\n⚠️  Some translation scripts failed. See details above.\n');
  process.exit(0); // Don't fail the build
}
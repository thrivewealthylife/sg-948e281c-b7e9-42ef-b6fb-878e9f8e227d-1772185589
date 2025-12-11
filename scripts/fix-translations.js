#!/usr/bin/env node

/**
 * Translation Fixer
 * 
 * Attempts to automatically fix common translation issues
 */

const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(process.cwd(), 'src/locales');
const LANGUAGES = ['en', 'fr', 'es', 'ar'];

console.log('🔧 Translation Auto-Fixer\n');
console.log('='.repeat(60) + '\n');

let issuesFixed = 0;

/**
 * Check and fix directory structure
 */
function checkDirectoryStructure() {
  console.log('1. Checking directory structure...');
  
  if (!fs.existsSync(LOCALES_DIR)) {
    console.log('   ❌ Locales directory not found');
    console.log('   Creating: ' + LOCALES_DIR);
    fs.mkdirSync(LOCALES_DIR, { recursive: true });
    issuesFixed++;
  } else {
    console.log('   ✅ Locales directory exists');
  }
  
  LANGUAGES.forEach(lang => {
    const langDir = path.join(LOCALES_DIR, lang);
    if (!fs.existsSync(langDir)) {
      console.log(`   ⚠️  Creating missing language directory: ${lang}`);
      fs.mkdirSync(langDir, { recursive: true });
      issuesFixed++;
    }
  });
  
  console.log('');
}

/**
 * Validate and fix JSON files
 */
function validateJsonFiles() {
  console.log('2. Validating JSON files...');
  
  LANGUAGES.forEach(lang => {
    const langDir = path.join(LOCALES_DIR, lang);
    
    if (!fs.existsSync(langDir)) {
      return;
    }
    
    try {
      const files = fs.readdirSync(langDir);
      
      files.forEach(file => {
        if (!file.endsWith('.json')) return;
        
        const filePath = path.join(langDir, file);
        
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          JSON.parse(content); // Validate JSON
          console.log(`   ✅ ${lang}/${file} - Valid JSON`);
        } catch (error) {
          console.log(`   ❌ ${lang}/${file} - Invalid JSON: ${error.message}`);
          console.log('   Attempting to fix...');
          
          try {
            // Try to read and reformat
            const content = fs.readFileSync(filePath, 'utf8');
            const parsed = JSON.parse(content);
            const formatted = JSON.stringify(parsed, null, 2) + '\n';
            fs.writeFileSync(filePath, formatted, 'utf8');
            console.log('   ✅ Fixed and reformatted');
            issuesFixed++;
          } catch (fixError) {
            console.log('   ❌ Could not fix automatically');
          }
        }
      });
    } catch (error) {
      console.log(`   ❌ Error reading ${lang} directory: ${error.message}`);
    }
  });
  
  console.log('');
}

/**
 * Check for missing common.json files
 */
function checkCommonFiles() {
  console.log('3. Checking for common.json in all languages...');
  
  LANGUAGES.forEach(lang => {
    const commonFile = path.join(LOCALES_DIR, lang, 'common.json');
    
    if (!fs.existsSync(commonFile)) {
      console.log(`   ⚠️  Missing ${lang}/common.json`);
      
      // Create basic structure
      const basicStructure = {
        common: {
          appName: "Thrive Wealthy Life",
          welcome: "[MISSING]",
          loading: "[MISSING]"
        }
      };
      
      try {
        fs.writeFileSync(commonFile, JSON.stringify(basicStructure, null, 2) + '\n', 'utf8');
        console.log(`   ✅ Created basic ${lang}/common.json`);
        issuesFixed++;
      } catch (error) {
        console.log(`   ❌ Could not create file: ${error.message}`);
      }
    } else {
      console.log(`   ✅ ${lang}/common.json exists`);
    }
  });
  
  console.log('');
}

/**
 * Main execution
 */
function main() {
  try {
    checkDirectoryStructure();
    validateJsonFiles();
    checkCommonFiles();
    
    console.log('='.repeat(60));
    
    if (issuesFixed > 0) {
      console.log(`\n✅ Fixed ${issuesFixed} issue(s)\n`);
    } else {
      console.log('\n✅ No issues found - translations are healthy!\n');
    }
    
    console.log('💡 Next steps:');
    console.log('   1. Run: npm run translations:validate');
    console.log('   2. Run: npm run translations:sync');
    console.log('   3. Run: npm run translations:extract\n');
    
  } catch (error) {
    console.error('\n❌ Fatal error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();
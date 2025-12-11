#!/usr/bin/env node

/**
 * Translation Key Extractor
 * 
 * Scans the codebase for t() calls and extracts translation keys
 * Helps identify missing translations and unused keys
 * 
 * Usage:
 *   node scripts/translations/extract-keys.js
 *   node scripts/translations/extract-keys.js --missing
 *   node scripts/translations/extract-keys.js --unused
 */

const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(process.cwd(), 'src');
const LOCALES_DIR = path.join(process.cwd(), 'src/locales');

// Improved regex to match t() calls with string literals
// Matches: t("key"), t('key'), t(`key`), and handles both single and double quotes
const T_CALL_REGEX = /\bt\s*\(\s*["'`]([^"'`]+)["'`]/g;

/**
 * Recursively scan directory for files
 */
function scanDirectory(dir, fileList = []) {
  try {
    if (!fs.existsSync(dir)) {
      console.warn(`Directory not found: ${dir}`);
      return fileList;
    }

    const files = fs.readdirSync(dir);
    
    files.forEach(file => {
      const filePath = path.join(dir, file);
      
      try {
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
          // Skip node_modules, locales, and build directories
          if (file !== 'node_modules' && file !== 'locales' && file !== '.next' && file !== 'out') {
            scanDirectory(filePath, fileList);
          }
        } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
          fileList.push(filePath);
        }
      } catch (error) {
        console.warn(`Error accessing ${filePath}: ${error.message}`);
      }
    });
  } catch (error) {
    console.error(`Error scanning directory ${dir}: ${error.message}`);
  }
  
  return fileList;
}

/**
 * Extract translation keys from file content
 */
function extractKeys(content) {
  const keys = new Set();
  let match;
  
  // Reset regex lastIndex
  T_CALL_REGEX.lastIndex = 0;
  
  while ((match = T_CALL_REGEX.exec(content)) !== null) {
    keys.add(match[1]);
  }
  
  return Array.from(keys);
}

/**
 * Load all translation keys from locale files
 */
function loadTranslationKeys(language = 'en') {
  const langDir = path.join(LOCALES_DIR, language);
  const keys = new Set();
  
  if (!fs.existsSync(langDir)) {
    console.error(`Language directory not found: ${langDir}`);
    return keys;
  }
  
  try {
    const files = fs.readdirSync(langDir);
    
    files.forEach(file => {
      if (file.endsWith('.json')) {
        try {
          const filePath = path.join(langDir, file);
          const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          const namespace = file.replace('.json', '');
          
          extractKeysFromObject(content, namespace === 'common' ? '' : `${namespace}:`, keys);
        } catch (error) {
          console.error(`Error loading ${file}: ${error.message}`);
        }
      }
    });
  } catch (error) {
    console.error(`Error reading language directory ${langDir}: ${error.message}`);
  }
  
  return keys;
}

/**
 * Recursively extract keys from translation object
 */
function extractKeysFromObject(obj, prefix, keys) {
  if (!obj || typeof obj !== 'object') return;
  
  Object.keys(obj).forEach(key => {
    const fullKey = prefix ? `${prefix}${key}` : key;
    
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      // Handle nested objects
      if (Array.isArray(obj[key])) {
        keys.add(fullKey);
      } else {
        extractKeysFromObject(obj[key], `${fullKey}.`, keys);
      }
    } else {
      keys.add(fullKey);
    }
  });
}

/**
 * Main execution
 */
function main() {
  try {
    const args = process.argv.slice(2);
    const showMissing = args.includes('--missing');
    const showUnused = args.includes('--unused');
    
    console.log('🔍 Scanning codebase for translation keys...\n');
    
    // Check if directories exist
    if (!fs.existsSync(SRC_DIR)) {
      console.error(`❌ Source directory not found: ${SRC_DIR}`);
      process.exit(1);
    }

    if (!fs.existsSync(LOCALES_DIR)) {
      console.error(`❌ Locales directory not found: ${LOCALES_DIR}`);
      process.exit(1);
    }
    
    // Scan all TypeScript/TSX files
    const files = scanDirectory(SRC_DIR);
    const usedKeys = new Set();
    
    console.log(`   Found ${files.length} files to scan\n`);
    
    files.forEach(file => {
      try {
        const content = fs.readFileSync(file, 'utf8');
        const keys = extractKeys(content);
        keys.forEach(key => usedKeys.add(key));
      } catch (error) {
        console.error(`Error reading file ${file}: ${error.message}`);
      }
    });
    
    // Load all available translation keys
    const availableKeys = loadTranslationKeys('en');
    
    console.log(`✅ Found ${usedKeys.size} unique translation keys in code`);
    console.log(`✅ Found ${availableKeys.size} keys in English translations\n`);
    
    // Find missing keys (used in code but not in translations)
    const missingKeys = Array.from(usedKeys).filter(key => !availableKeys.has(key));
    
    // Find unused keys (in translations but not used in code)
    const unusedKeys = Array.from(availableKeys).filter(key => !usedKeys.has(key));
    
    if (showMissing || (!showMissing && !showUnused)) {
      if (missingKeys.length > 0) {
        console.log('❌ Missing Translation Keys:');
        console.log('   (Used in code but not found in translation files)\n');
        missingKeys.sort().forEach(key => {
          console.log(`   - ${key}`);
        });
        console.log('');
      } else {
        console.log('✅ No missing translation keys!\n');
      }
    }
    
    if (showUnused || (!showMissing && !showUnused)) {
      if (unusedKeys.length > 0) {
        console.log('⚠️  Unused Translation Keys:');
        console.log('   (Found in translations but not used in code)\n');
        unusedKeys.sort().forEach(key => {
          console.log(`   - ${key}`);
        });
        console.log('');
      } else {
        console.log('✅ No unused translation keys!\n');
      }
    }
    
    // Summary
    console.log('📊 Summary:');
    console.log(`   Used in code: ${usedKeys.size}`);
    console.log(`   Available: ${availableKeys.size}`);
    console.log(`   Missing: ${missingKeys.length}`);
    console.log(`   Unused: ${unusedKeys.length}`);
    
    // Exit with error if missing keys found in CI
    if (missingKeys.length > 0 && process.env.CI) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Fatal error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { scanDirectory, extractKeys, loadTranslationKeys };
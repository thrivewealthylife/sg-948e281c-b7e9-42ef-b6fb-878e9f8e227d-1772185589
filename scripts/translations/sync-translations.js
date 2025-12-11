#!/usr/bin/env node

/**
 * Translation Sync Utility
 * 
 * Synchronizes translation files across languages
 * - Finds missing keys in non-English translations
 * - Creates placeholder entries for missing keys
 * - Maintains structure consistency
 * 
 * Usage:
 *   node scripts/translations/sync-translations.js
 *   node scripts/translations/sync-translations.js --dry-run
 */

const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(process.cwd(), 'src/locales');
const LANGUAGES = ['en', 'fr', 'es', 'ar'];
const BASE_LANGUAGE = 'en';

/**
 * Load JSON file safely
 */
function loadJSON(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      return null;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error loading ${filePath}: ${error.message}`);
    return null;
  }
}

/**
 * Save JSON file with formatting
 */
function saveJSON(filePath, data) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    return true;
  } catch (error) {
    console.error(`Error saving ${filePath}: ${error.message}`);
    return false;
  }
}

/**
 * Get all JSON files in a language directory
 */
function getNamespaceFiles(language) {
  const langDir = path.join(LOCALES_DIR, language);
  
  if (!fs.existsSync(langDir)) {
    console.warn(`Language directory not found: ${langDir}`);
    return [];
  }
  
  try {
    return fs.readdirSync(langDir)
      .filter(file => file.endsWith('.json'))
      .map(file => ({
        name: file.replace('.json', ''),
        path: path.join(langDir, file)
      }));
  } catch (error) {
    console.error(`Error reading directory ${langDir}: ${error.message}`);
    return [];
  }
}

/**
 * Deep merge objects, keeping target values when present
 */
function deepMerge(target, source, prefix = '') {
  const missing = [];
  
  if (!source || typeof source !== 'object') return missing;
  
  Object.keys(source).forEach(key => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (!(key in target)) {
      // Key missing in target
      missing.push(fullKey);
      target[key] = `[MISSING: ${fullKey}]`;
    } else if (
      typeof source[key] === 'object' && 
      source[key] !== null && 
      !Array.isArray(source[key])
    ) {
      // Recursively merge nested objects
      if (typeof target[key] !== 'object' || target[key] === null) {
        target[key] = {};
      }
      const nestedMissing = deepMerge(target[key], source[key], fullKey);
      missing.push(...nestedMissing);
    }
  });
  
  return missing;
}

/**
 * Sync translations for a specific namespace
 */
function syncNamespace(namespace, dryRun = false) {
  console.log(`\n📄 Syncing namespace: ${namespace}`);
  
  // Load base language (English)
  const baseFile = path.join(LOCALES_DIR, BASE_LANGUAGE, `${namespace}.json`);
  const baseData = loadJSON(baseFile);
  
  if (!baseData) {
    console.error(`   ❌ Could not load base file: ${baseFile}`);
    return;
  }
  
  // Sync each target language
  LANGUAGES.forEach(lang => {
    if (lang === BASE_LANGUAGE) return;
    
    const targetFile = path.join(LOCALES_DIR, lang, `${namespace}.json`);
    
    // Create file if it doesn't exist
    if (!fs.existsSync(targetFile)) {
      console.log(`   ⚠️  Creating new file: ${targetFile}`);
      
      if (!dryRun) {
        const langDir = path.join(LOCALES_DIR, lang);
        if (!fs.existsSync(langDir)) {
          fs.mkdirSync(langDir, { recursive: true });
        }
        saveJSON(targetFile, baseData);
      }
      return;
    }
    
    // Load target language file
    const targetData = loadJSON(targetFile);
    
    if (!targetData) {
      console.error(`   ❌ Could not load target file: ${targetFile}`);
      return;
    }
    
    // Find missing keys
    const missingKeys = deepMerge(targetData, baseData);
    
    if (missingKeys.length > 0) {
      console.log(`   ⚠️  ${lang}: ${missingKeys.length} missing keys`);
      missingKeys.slice(0, 5).forEach(key => console.log(`      - ${key}`));
      if (missingKeys.length > 5) {
        console.log(`      ... and ${missingKeys.length - 5} more`);
      }
      
      if (!dryRun) {
        if (saveJSON(targetFile, targetData)) {
          console.log(`   ✅ Updated: ${targetFile}`);
        }
      }
    } else {
      console.log(`   ✅ ${lang}: No missing keys`);
    }
  });
}

/**
 * Main execution
 */
function main() {
  try {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');
    
    if (dryRun) {
      console.log('🔍 DRY RUN MODE - No files will be modified\n');
    }
    
    console.log('🌍 Synchronizing translations across languages...');
    console.log(`   Base language: ${BASE_LANGUAGE}`);
    console.log(`   Target languages: ${LANGUAGES.filter(l => l !== BASE_LANGUAGE).join(', ')}`);
    
    // Check if locales directory exists
    if (!fs.existsSync(LOCALES_DIR)) {
      console.error(`❌ Locales directory not found: ${LOCALES_DIR}`);
      process.exit(1);
    }
    
    // Get all namespaces from base language
    const namespaces = getNamespaceFiles(BASE_LANGUAGE);
    
    if (namespaces.length === 0) {
      console.error('❌ No namespace files found in base language');
      process.exit(1);
    }
    
    console.log(`   Namespaces: ${namespaces.map(n => n.name).join(', ')}`);
    
    // Sync each namespace
    namespaces.forEach(namespace => {
      syncNamespace(namespace.name, dryRun);
    });
    
    console.log('\n✅ Translation sync complete!\n');
    
    if (dryRun) {
      console.log('💡 Run without --dry-run to apply changes\n');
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

module.exports = { loadJSON, saveJSON, deepMerge, syncNamespace };
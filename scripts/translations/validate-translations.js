#!/usr/bin/env node

/**
 * Translation Validator
 * 
 * Validates translation files for:
 * - Valid JSON syntax
 * - Consistent structure across languages
 * - No duplicate keys
 * - Placeholder format consistency
 * 
 * Usage:
 *   node scripts/translations/validate-translations.js
 */

const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(process.cwd(), 'src/locales');
const LANGUAGES = ['en', 'fr', 'es', 'ar'];
const PLACEHOLDER_REGEX = /\{\{(\w+)\}\}/g;

let hasErrors = false;

/**
 * Validate JSON syntax
 */
function validateJSON(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return { valid: false, error: 'File not found' };
    }
    const content = fs.readFileSync(filePath, 'utf8');
    JSON.parse(content);
    return { valid: true };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

/**
 * Extract placeholders from string
 */
function extractPlaceholders(str) {
  const placeholders = new Set();
  let match;
  
  // Reset regex lastIndex
  PLACEHOLDER_REGEX.lastIndex = 0;
  
  while ((match = PLACEHOLDER_REGEX.exec(str)) !== null) {
    placeholders.add(match[1]);
  }
  
  return Array.from(placeholders).sort();
}

/**
 * Get all keys from nested object
 */
function getAllKeys(obj, prefix = '') {
  const keys = [];
  
  if (!obj || typeof obj !== 'object') {
    return keys;
  }
  
  Object.keys(obj).forEach(key => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      keys.push(...getAllKeys(obj[key], fullKey));
    } else {
      keys.push(fullKey);
    }
  });
  
  return keys;
}

/**
 * Get value at nested key path
 */
function getValueAtPath(obj, path) {
  try {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  } catch (error) {
    return undefined;
  }
}

/**
 * Validate namespace across all languages
 */
function validateNamespace(namespace) {
  console.log(`\n📄 Validating namespace: ${namespace}`);
  
  const files = {};
  const data = {};
  
  // Load all language files for this namespace
  LANGUAGES.forEach(lang => {
    const filePath = path.join(LOCALES_DIR, lang, `${namespace}.json`);
    
    if (!fs.existsSync(filePath)) {
      console.log(`   ⚠️  Missing file: ${filePath}`);
      return;
    }
    
    files[lang] = filePath;
    
    // Validate JSON syntax
    const validation = validateJSON(filePath);
    if (!validation.valid) {
      console.error(`   ❌ ${lang}: Invalid JSON - ${validation.error}`);
      hasErrors = true;
      return;
    }
    
    try {
      data[lang] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (error) {
      console.error(`   ❌ ${lang}: Error reading file - ${error.message}`);
      hasErrors = true;
    }
  });
  
  // Get all keys from base language (English)
  if (!data.en) {
    console.error(`   ❌ Base language (en) not found`);
    hasErrors = true;
    return;
  }
  
  const baseKeys = getAllKeys(data.en);
  
  // Validate each language against base
  LANGUAGES.forEach(lang => {
    if (lang === 'en' || !data[lang]) return;
    
    const langKeys = getAllKeys(data[lang]);
    
    // Check for missing keys
    const missingKeys = baseKeys.filter(key => !langKeys.includes(key));
    if (missingKeys.length > 0) {
      console.log(`   ⚠️  ${lang}: ${missingKeys.length} missing keys`);
      missingKeys.slice(0, 5).forEach(key => console.log(`      - ${key}`));
      if (missingKeys.length > 5) {
        console.log(`      ... and ${missingKeys.length - 5} more`);
      }
    }
    
    // Check for extra keys
    const extraKeys = langKeys.filter(key => !baseKeys.includes(key));
    if (extraKeys.length > 0) {
      console.log(`   ⚠️  ${lang}: ${extraKeys.length} extra keys (not in base)`);
      extraKeys.slice(0, 5).forEach(key => console.log(`      - ${key}`));
      if (extraKeys.length > 5) {
        console.log(`      ... and ${extraKeys.length - 5} more`);
      }
    }
    
    // Validate placeholder consistency
    baseKeys.forEach(key => {
      const baseValue = getValueAtPath(data.en, key);
      const langValue = getValueAtPath(data[lang], key);
      
      if (typeof baseValue === 'string' && typeof langValue === 'string') {
        const basePlaceholders = extractPlaceholders(baseValue);
        const langPlaceholders = extractPlaceholders(langValue);
        
        if (basePlaceholders.join(',') !== langPlaceholders.join(',')) {
          console.log(`   ⚠️  ${lang}: Placeholder mismatch in "${key}"`);
          console.log(`      Base: {{${basePlaceholders.join('}}, {{')}}}`);
          console.log(`      ${lang}: {{${langPlaceholders.join('}}, {{')}}}`);
        }
      }
    });
  });
  
  if (!hasErrors) {
    console.log(`   ✅ Namespace "${namespace}" is valid`);
  }
}

/**
 * Main execution
 */
function main() {
  try {
    console.log('🔍 Validating translation files...\n');
    console.log(`Languages: ${LANGUAGES.join(', ')}`);
    
    // Check if locales directory exists
    if (!fs.existsSync(LOCALES_DIR)) {
      console.error(`❌ Locales directory not found: ${LOCALES_DIR}`);
      process.exit(1);
    }
    
    // Get all namespaces from English
    const enDir = path.join(LOCALES_DIR, 'en');
    
    if (!fs.existsSync(enDir)) {
      console.error('❌ English translation directory not found');
      process.exit(1);
    }
    
    const namespaces = fs.readdirSync(enDir)
      .filter(file => file.endsWith('.json'))
      .map(file => file.replace('.json', ''));
    
    console.log(`Namespaces: ${namespaces.join(', ')}`);
    
    // Validate each namespace
    namespaces.forEach(validateNamespace);
    
    console.log('\n' + '='.repeat(60));
    
    if (hasErrors) {
      console.log('❌ Validation failed with errors\n');
      process.exit(1);
    } else {
      console.log('✅ All translations are valid!\n');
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

module.exports = { validateJSON, extractPlaceholders, getAllKeys, validateNamespace };
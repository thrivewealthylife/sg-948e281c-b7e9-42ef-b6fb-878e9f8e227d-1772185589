# Translation Management Scripts

This directory contains utilities for managing translations across multiple languages.

## Available Scripts

### 1. Extract Keys (`extract-keys.js`)

Scans the codebase for translation keys used in `t()` calls and compares them with available translations.

**Usage:**
```bash
# Show all missing and unused keys
node scripts/translations/extract-keys.js

# Show only missing keys (used in code but not translated)
node scripts/translations/extract-keys.js --missing

# Show only unused keys (translated but not used in code)
node scripts/translations/extract-keys.js --unused
```

**What it does:**
- Scans all `.ts` and `.tsx` files in the `src` directory
- Extracts translation keys from `t()` function calls
- Compares with keys in `src/locales/en/*.json` files
- Reports missing and unused translation keys

### 2. Sync Translations (`sync-translations.js`)

Synchronizes translation files across all languages, ensuring all languages have the same structure.

**Usage:**
```bash
# Preview changes without modifying files
node scripts/translations/sync-translations.js --dry-run

# Apply synchronization
node scripts/translations/sync-translations.js
```

**What it does:**
- Uses English (`en`) as the base language
- Checks all target languages (`fr`, `es`, `ar`)
- Adds missing keys with `[MISSING: key.path]` placeholders
- Creates missing language files if needed
- Maintains nested object structure

### 3. Validate Translations (`validate-translations.js`)

Validates translation files for consistency and correctness.

**Usage:**
```bash
node scripts/translations/validate-translations.js
```

**What it does:**
- Validates JSON syntax in all translation files
- Checks for missing keys in each language
- Identifies extra keys not present in base language
- Validates placeholder consistency (e.g., `{{count}}`, `{{name}}`)
- Reports structural inconsistencies

## NPM Scripts

These scripts are also available as npm commands (configured in `package.json`):

```bash
# Extract translation keys
npm run translations:extract

# Sync translations across languages
npm run translations:sync

# Validate all translation files
npm run translations:validate

# Run extract + validate together
npm run translations:check
```

## Workflow

### Adding New Translation Keys

1. **Add the key to English** (`src/locales/en/common.json` or appropriate namespace):
   ```json
   {
     "myFeature": {
       "title": "My Feature Title",
       "description": "Feature description here"
     }
   }
   ```

2. **Sync to other languages**:
   ```bash
   npm run translations:sync
   ```

3. **Translate the placeholders**:
   Open each language file and replace `[MISSING: ...]` with actual translations.

4. **Validate**:
   ```bash
   npm run translations:validate
   ```

### Removing Unused Keys

1. **Find unused keys**:
   ```bash
   npm run translations:extract -- --unused
   ```

2. **Remove from all language files**:
   Manually remove the identified keys from all JSON files.

3. **Validate**:
   ```bash
   npm run translations:validate
   ```

## Translation File Structure

```
src/locales/
├── en/           # English (base language)
│   ├── common.json
│   ├── auth.json
│   └── ...
├── fr/           # French
│   ├── common.json
│   └── ...
├── es/           # Spanish
│   └── ...
└── ar/           # Arabic
    └── ...
```

## Placeholder Format

Use double curly braces for dynamic values:

```json
{
  "greeting": "Hello, {{name}}!",
  "itemCount": "{{count}} items",
  "progress": "{{current}} of {{total}}"
}
```

## Pluralization

i18next handles pluralization automatically:

```json
{
  "itemCount": "{{count}} item",
  "itemCount_plural": "{{count}} items"
}
```

For languages with complex plural rules (Arabic, etc.), additional forms may be needed:
```json
{
  "itemCount_zero": "No items",
  "itemCount_one": "One item",
  "itemCount_two": "Two items",
  "itemCount_few": "{{count}} items",
  "itemCount_many": "{{count}} items",
  "itemCount_other": "{{count}} items"
}
```

## Best Practices

1. **Always sync after adding keys**: Run `npm run translations:sync` after adding new English keys
2. **Validate regularly**: Run `npm run translations:validate` before committing
3. **Keep namespaces organized**: Group related translations in the same namespace file
4. **Use descriptive keys**: Prefer `profile.uploadPhoto` over `profile.btn1`
5. **Maintain placeholder consistency**: Ensure all languages use the same placeholders
6. **Test with different languages**: Switch languages in the app to verify translations display correctly

## Troubleshooting

### "Directory not found" errors
- Ensure you're running scripts from the project root
- Check that `src/locales/` directory exists

### "Invalid JSON" errors
- Check for syntax errors in JSON files (missing commas, brackets, etc.)
- Use a JSON validator or IDE with JSON support

### Missing translations not detected
- Ensure you're using the `t()` function with string literals
- Template literals or dynamic keys won't be detected by the extract script

### Placeholder mismatches
- Check that all translations use the same variable names
- Example: If English uses `{{count}}`, all languages should too (not `{{numero}}`)

## CI/CD Integration

The extract-keys script exits with code 1 if missing keys are found and `CI=true` environment variable is set. This allows you to fail builds when translations are incomplete:

```yaml
# .github/workflows/ci.yml
- name: Check translations
  run: npm run translations:check
  env:
    CI: true
```
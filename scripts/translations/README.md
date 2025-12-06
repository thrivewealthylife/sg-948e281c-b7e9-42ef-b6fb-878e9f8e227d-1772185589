# Translation Management Scripts

Professional translation workflow tools for Thrive Wealthy Life.

## Available Scripts

### 1. Extract Translation Keys

Scans your codebase and extracts all translation keys used in `t()` calls.

```bash
# Show all keys (used, missing, unused)
node scripts/translations/extract-keys.js

# Show only missing keys
node scripts/translations/extract-keys.js --missing

# Show only unused keys
node scripts/translations/extract-keys.js --unused
```

**Use Cases:**
- Find translation keys used in code but missing from translation files
- Identify unused translations that can be removed
- Audit before deployment

---

### 2. Sync Translations

Synchronizes translation files across all languages based on English (base language).

```bash
# Dry run (preview changes without modifying files)
node scripts/translations/sync-translations.js --dry-run

# Apply changes
node scripts/translations/sync-translations.js
```

**What it does:**
- Creates missing namespace files in other languages
- Adds missing keys with `[MISSING: key]` placeholders
- Maintains nested structure consistency
- Preserves existing translations

**Use Cases:**
- After adding new keys to English translations
- Before sending to translators
- After adding a new language

---

### 3. Validate Translations

Validates all translation files for common issues.

```bash
node scripts/translations/validate-translations.js
```

**Checks for:**
- ✅ Valid JSON syntax
- ✅ Missing keys in non-English languages
- ✅ Extra keys not in base language
- ✅ Placeholder consistency ({{count}} must match across languages)
- ✅ Structure consistency

**Use Cases:**
- Before committing translation changes
- CI/CD validation
- After receiving translations from translators

---

## Workflow

### Adding New Features

1. **Add English translations first:**
   ```json
   // src/locales/en/exercises.json
   {
     "breathwork": {
       "title": "Breathwork",
       "description": "Breathing exercises"
     }
   }
   ```

2. **Sync to other languages:**
   ```bash
   node scripts/translations/sync-translations.js
   ```
   
   This creates placeholders in FR, ES, AR:
   ```json
   {
     "breathwork": {
       "title": "[MISSING: breathwork.title]",
       "description": "[MISSING: breathwork.description]"
     }
   }
   ```

3. **Send to translators:**
   - Search for `[MISSING:` in translation files
   - Extract these keys and send to translators
   - Or use a translation management service (see below)

4. **Validate before commit:**
   ```bash
   node scripts/translations/validate-translations.js
   ```

---

### Removing Unused Translations

1. **Find unused keys:**
   ```bash
   node scripts/translations/extract-keys.js --unused
   ```

2. **Review and remove manually** (automated cleanup not recommended - keys might be used dynamically)

---

### Adding a New Language

1. **Create language directory:**
   ```bash
   mkdir src/locales/de  # German
   ```

2. **Add language to config:**
   ```typescript
   // src/lib/i18n.ts
   export const supportedLanguages = ["en", "fr", "es", "ar", "de"];
   
   export const languageConfig = {
     de: { nativeName: "Deutsch", dir: "ltr" }
   };
   ```

3. **Sync translations:**
   ```bash
   node scripts/translations/sync-translations.js
   ```

4. **Update languages in scripts:**
   ```javascript
   // scripts/translations/*.js
   const LANGUAGES = ['en', 'fr', 'es', 'ar', 'de'];
   ```

---

## CI/CD Integration

### GitHub Actions Example

```yaml
# .github/workflows/translations.yml
name: Validate Translations

on:
  pull_request:
    paths:
      - 'src/locales/**'
  push:
    branches:
      - main

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Extract translation keys
        run: node scripts/translations/extract-keys.js
        env:
          CI: true  # Exit with error if missing keys found
      
      - name: Validate translations
        run: node scripts/translations/validate-translations.js
```

---

## Translation Management Services (Optional)

For professional translation workflows, consider these services:

### **1. Lokalise** (Recommended)
- **Best for:** Teams with professional translators
- **Features:**
  - Automatic sync with GitHub
  - Translation memory
  - Machine translation suggestions
  - Translator collaboration
  - Quality assurance checks
- **Pricing:** Free for open source, $120/month for teams
- **Setup:** https://lokalise.com/

### **2. Crowdin**
- **Best for:** Open source projects, community translations
- **Features:**
  - Free for open source
  - Community translation platform
  - GitHub integration
  - Translation suggestions
- **Pricing:** Free for open source, $40/month for small teams
- **Setup:** https://crowdin.com/

### **3. POEditor**
- **Best for:** Simple projects, budget-conscious teams
- **Features:**
  - Simple interface
  - API access
  - Translation memory
  - Version control
- **Pricing:** Free for 1 project, $19/month for 5 projects
- **Setup:** https://poeditor.com/

---

## Manual Translation Workflow

If using manual translation:

1. **Export keys to CSV/JSON:**
   ```bash
   node scripts/translations/extract-keys.js > keys.txt
   ```

2. **Share with translators:**
   - Google Sheets (create from JSON)
   - Excel files
   - Direct JSON file access

3. **Import translations:**
   - Update JSON files manually
   - Or write a custom import script

4. **Validate:**
   ```bash
   node scripts/translations/validate-translations.js
   ```

---

## Best Practices

### ✅ DO:
- Always add English translations first
- Run sync before sending to translators
- Validate before committing
- Use descriptive key names: `exercises.meditation.beginnerTip`
- Keep similar features in same namespace
- Use placeholders for dynamic content: `{{count}}`

### ❌ DON'T:
- Don't hardcode strings in components
- Don't use generic keys: `text1`, `label2`
- Don't translate in non-English files first
- Don't manually copy keys between languages (use sync script)
- Don't commit untranslated `[MISSING:]` placeholders to production

---

## NPM Scripts (Add to package.json)

```json
{
  "scripts": {
    "i18n:extract": "node scripts/translations/extract-keys.js",
    "i18n:sync": "node scripts/translations/sync-translations.js",
    "i18n:validate": "node scripts/translations/validate-translations.js",
    "i18n:check": "npm run i18n:extract && npm run i18n:validate"
  }
}
```

Usage:
```bash
npm run i18n:extract   # Find missing/unused keys
npm run i18n:sync      # Sync translations
npm run i18n:validate  # Validate all files
npm run i18n:check     # Full audit
```

---

## Troubleshooting

### "Missing keys" warning but translation exists

**Cause:** Key structure mismatch or typo

**Fix:**
1. Check exact key path in English file
2. Verify nesting structure matches
3. Run sync script to fix structure

### Placeholder mismatch error

**Cause:** `{{count}}` in English but `{{numero}}` in Spanish

**Fix:**
1. Placeholder variable names MUST match across all languages
2. Update translation to use same placeholder name
3. Only the surrounding text should differ

### Unused keys detected

**Cause:** Translation exists but not used in code

**Options:**
1. Remove if truly unused
2. Keep if used dynamically (e.g., from database)
3. Add code comment explaining dynamic usage

---

## Support

For questions or issues with translation scripts:
1. Check this README
2. Review script comments in `scripts/translations/*.js`
3. Test with `--dry-run` flag first
4. Contact development team

---

## Future Enhancements

Potential improvements:

- [ ] Automatic translation via Google Translate API (for first draft)
- [ ] Export to CSV/Excel for translators
- [ ] Import from CSV/Excel
- [ ] Real-time translation memory
- [ ] Automated PR creation for translation updates
- [ ] Translation coverage metrics
- [ ] Visual diff tool for translation changes

---

Happy translating! 🌍
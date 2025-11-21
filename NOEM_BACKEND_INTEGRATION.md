
# Noem AI Widget - Backend Integration Guide

## Overview
The Noem AI widget is now integrated at the **backend/server level** for better performance, reliability, and deployment consistency across your entire application.

## Architecture

### 1. Server-Side Script Delivery
**File:** `src/pages/api/noem/widget-script.ts`

This API endpoint:
- Fetches the Noem widget configuration from the `site_settings` database table
- Returns the widget JavaScript snippet
- Handles caching (5 min client-side, 10 min CDN-side)
- Provides graceful fallbacks if the widget is disabled or not configured

**Key Features:**
- ✅ Database-driven configuration (no code changes needed)
- ✅ Automatic caching for performance
- ✅ Error handling and fallback behavior
- ✅ Single source of truth for widget settings

### 2. Document-Level Injection
**File:** `src/pages/_document.tsx`

The widget script is injected in Next.js's custom `_document.tsx` file, which means:
- ✅ Loads on **every page** automatically
- ✅ Loads **before** any page content (server-side rendering)
- ✅ No per-page configuration needed
- ✅ Better SEO and performance

### 3. Admin Configuration UI
**File:** `src/pages/admin/index.tsx` (Integrations tab)

Admins can:
- Enable/disable the widget with a toggle
- Paste the Noem widget snippet code
- Preview the configuration
- Save settings to the database

## How It Works

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User visits any page on the site                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Next.js renders _document.tsx (server-side)             │
│    - Includes script loader for Noem widget                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Browser loads page and executes Noem script loader      │
│    - Makes request to /api/noem/widget-script              │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. API endpoint fetches config from database               │
│    - Checks if widget is enabled                           │
│    - Returns widget snippet or empty script                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Browser executes Noem widget script                     │
│    - Widget appears on page (if enabled)                   │
└─────────────────────────────────────────────────────────────┘
```

## Configuration

### Database Schema
The widget configuration is stored in the `site_settings` table:

```sql
{
  "key": "noem_widget_config",
  "value": {
    "enabled": true,
    "snippet": "<script>...</script>",
    "updated_at": "2025-11-21T17:00:00Z"
  }
}
```

### Admin UI Configuration

1. **Navigate to Admin Dashboard**
   - Go to `/admin`
   - Click on "Integrations" tab
   - Find the "Noem AI Widget Integration" section

2. **Configure the Widget**
   - Toggle "Enable" to activate/deactivate
   - Paste your Noem widget snippet (including `<script>` tags)
   - Click "Save Configuration"

3. **Test the Widget**
   - Navigate to any page on your site
   - The widget should appear (if enabled)
   - Check browser console for any errors

## Benefits of Backend Integration

### Performance
- ✅ **Cached responses**: API endpoint caches widget script for faster loads
- ✅ **Parallel loading**: Script loads alongside page content
- ✅ **No layout shift**: Widget loads after page content is rendered

### Reliability
- ✅ **Error handling**: Graceful fallbacks if widget fails to load
- ✅ **Consistent deployment**: Same behavior across all pages
- ✅ **Database-driven**: No code changes needed to update widget

### Maintainability
- ✅ **Single source of truth**: Configuration stored in database
- ✅ **Admin UI control**: Non-technical users can manage widget
- ✅ **Version control**: Widget changes tracked in database
- ✅ **Easy rollback**: Disable widget with a single toggle

## Troubleshooting

### Widget Not Appearing

1. **Check Admin Configuration**
   - Verify widget is enabled in Admin → Integrations
   - Ensure snippet code is valid and complete

2. **Check Browser Console**
   - Look for errors related to Noem widget
   - Verify `/api/noem/widget-script` is returning valid JavaScript

3. **Check Database**
   - Verify `site_settings` table has `noem_widget_config` entry
   - Ensure `enabled` is `true` and `snippet` is not empty

4. **Clear Cache**
   - Clear browser cache
   - Wait 5-10 minutes for API cache to expire
   - Or restart Next.js server to force cache refresh

### Widget Script Errors

If you see JavaScript errors in the console:

1. **Verify Snippet Syntax**
   - Ensure the snippet from Noem dashboard is complete
   - Check for any special characters that need escaping

2. **Check Noem Agent ID**
   - Verify the agent ID in the snippet is correct
   - Confirm it matches your Noem dashboard configuration

3. **Test in Isolation**
   - Create a simple HTML file with just the snippet
   - If it works there, the issue is with integration
   - If it fails, the snippet itself may be invalid

## API Reference

### GET /api/noem/widget-script

Returns the Noem widget JavaScript snippet.

**Response Headers:**
- `Content-Type: application/javascript`
- `Cache-Control: public, max-age=300, s-maxage=600`

**Response:**
```javascript
// If enabled and configured:
(function() {
  var script = document.createElement('script');
  script.src = 'https://cdn.noem.ai/widget.js';
  script.setAttribute('data-agent-id', 'your-agent-id');
  document.head.appendChild(script);
})();

// If disabled or not configured:
// Noem widget not configured
```

## Migration Notes

If you had the widget configured before this backend integration:

1. The old client-side injection code in `AppLayout.tsx` has been removed
2. Your existing configuration in the database will be automatically used
3. No action needed - the widget will continue to work
4. If you experience issues, re-save the configuration in Admin → Integrations

## Future Enhancements

Potential improvements for the Noem integration:

- [ ] Add widget appearance customization (position, colors, etc.)
- [ ] Support multiple widget configurations per page/route
- [ ] Add analytics integration to track widget usage
- [ ] Implement A/B testing for different widget configurations
- [ ] Add widget preview in admin UI before saving
- [ ] Support conditional loading (e.g., only for logged-in users)

## Support

For Noem-specific issues:
- 📚 [Noem Documentation](https://docs.noem.ai)
- 🎯 [Noem Dashboard](https://dashboard.noem.ai)

For integration issues:
- Check this guide first
- Review browser console for errors
- Contact your development team

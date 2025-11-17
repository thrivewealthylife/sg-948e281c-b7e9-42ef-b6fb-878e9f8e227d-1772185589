
# Noem AI Integration Setup Guide

## 🚨 CRITICAL: Fix Your Agent ID Configuration

### Current Issue
Your `.env.local` file has:
```
NEXT_PUBLIC_NOEM_AI_AGENT_ID=TWL AI Coach
```

This is **WRONG**. "TWL AI Coach" is a human-readable name, not the Bot ID.

### ✅ Correct Format
The Bot ID should look like:
```
NEXT_PUBLIC_NOEM_AI_AGENT_ID=agent_abc123xyz
```
or
```
NEXT_PUBLIC_NOEM_AI_AGENT_ID=bot_xyz789abc
```

## 📍 How to Find Your Actual Bot ID

1. **Login to Noem Dashboard**
   - Go to https://app.noem.ai
   - Login to your account

2. **Navigate to Your Agent**
   - Find "TWL AI Coach" in your agents list
   - Click to open the agent details

3. **Locate the Bot ID**
   - Look for fields labeled:
     - "Agent ID"
     - "Bot ID"
     - "Widget ID"
     - "Integration ID"
   - Copy the **alphanumeric string** (NOT the agent name)

4. **Update Configuration**
   - Open `.env.local` file
   - Replace line 34 with your actual Bot ID:
     ```
     NEXT_PUBLIC_NOEM_AI_AGENT_ID=your_actual_bot_id_here
     ```
   - Save the file

5. **Restart Your Server**
   ```bash
   npm run dev
   ```

6. **Test the Connection**
   - Go to http://localhost:3000/ai-workspace
   - Click "Test Noem AI" in the Testing tab
   - Verify you get a successful response

## 🔧 Webhook Configuration

### 1. Noem Callback Webhook
**Purpose:** General agent events

**Endpoint:** `https://your-domain.com/api/webhooks/noem-callback`

**Configuration in Noem Dashboard:**
- Webhook URL: Your production URL + `/api/webhooks/noem-callback`
- Method: POST
- Headers: Add `x-webhook-secret: your-secret-here`
- Events: Select all relevant events

### 2. Module Completion Webhook
**Purpose:** Track when users complete modules

**Endpoint:** `https://your-domain.com/api/webhooks/noem-module-complete`

**Expected Payload:**
```json
{
  "user_id": "uuid",
  "content_id": "uuid",
  "completion_source": "guided" | "recorded" | "manual",
  "timestamp": "ISO 8601 timestamp"
}
```

### 3. Webhook Security
Update your `.env.local`:
```
NOEM_WEBHOOK_SECRET=generate-a-strong-random-secret-here
```

Then configure the same secret in your Noem dashboard webhook settings.

## 🧪 Testing Your Setup

### Method 1: AI Workspace (Recommended)
1. Go to `/ai-workspace`
2. Navigate to "Noem AI" tab
3. Verify your Bot ID format
4. Click "Test Connection"
5. Check for successful response

### Method 2: Advanced Diagnostics
1. Go to `/admin/noem-diagnostics`
2. Click "Run Full Diagnostics"
3. Review detailed error messages
4. Follow specific troubleshooting steps

### Method 3: Direct Chat Test
1. Go to `/ai-coach`
2. Send a test message
3. Verify you receive a response
4. Check that the response is coherent

## ❗ Common Issues & Solutions

### Issue: 504 Gateway Timeout
**Cause:** Incorrect Bot ID format (using name instead of ID)

**Solution:**
1. Find your actual Bot ID in Noem dashboard
2. Update `NEXT_PUBLIC_NOEM_AI_AGENT_ID` in `.env.local`
3. Restart server

### Issue: 401 Unauthorized
**Cause:** Invalid or missing API key

**Solution:**
1. Verify API key in Noem dashboard
2. Update `NEXT_PUBLIC_NOEM_AI_API_KEY` in `.env.local`
3. Ensure no extra spaces or line breaks
4. Restart server

### Issue: Widget Not Opening
**Cause:** Bot Element Trigger misconfiguration

**Solution:**
1. In Noem dashboard, go to Widget Settings
2. Create Bot Element Trigger:
   - Trigger Name: "TWL AI"
   - Element ID: "twl-ai"
   - CSS Selector: Element ID
3. Ensure your actual Bot ID is used in `NoemNativeWidget` component
4. Check browser console for JavaScript errors

### Issue: Webhook Not Receiving Events
**Cause:** Incorrect webhook URL or secret

**Solution:**
1. Verify webhook URL in Noem dashboard matches your deployment
2. Ensure webhook secret matches in both places
3. Check webhook logs in `/admin/webhook-logs`
4. Test webhook with curl:
   ```bash
   curl -X POST https://your-domain.com/api/webhooks/noem-callback \
     -H "Content-Type: application/json" \
     -H "x-webhook-secret: your-secret" \
     -d '{"event":"test","data":{}}'
   ```

## 📞 Getting Help from Noem Support

If you're still having issues, contact Noem support with these details:

**Subject:** "Help Finding Bot ID for Native Widget Integration"

**Message Template:**
```
I'm integrating your native JavaScript widget and need help finding the correct Bot ID / Agent ID.

Current configuration:
- Agent Name: "TWL AI Coach"
- Current AGENT_ID value: "TWL AI Coach" (I understand this is incorrect)
- Integration type: Native JavaScript widget
- Framework: React/Next.js

Questions:
1. Where can I find the actual Bot ID or Agent ID for my agent?
2. What format should this ID be in?
3. Is the Bot ID the same as the Agent ID, or are they different?

I'm experiencing 504 timeout errors when trying to send messages to the agent.

Thank you!
```

## 🎯 Quick Fix Checklist

- [ ] Found actual Bot ID in Noem dashboard (alphanumeric string)
- [ ] Updated `NEXT_PUBLIC_NOEM_AI_AGENT_ID` in `.env.local`
- [ ] Removed any spaces or quotes from Bot ID
- [ ] Verified API key is correct
- [ ] Restarted development server (`npm run dev`)
- [ ] Tested connection in AI Workspace
- [ ] Verified webhook URLs match deployment
- [ ] Set up webhook secret
- [ ] Tested webhooks with sample payload
- [ ] Checked for errors in browser console
- [ ] Reviewed webhook logs for any failures

## 📚 Additional Resources

- **Noem Dashboard:** https://app.noem.ai
- **AI Workspace:** `/ai-workspace` (in your app)
- **Advanced Diagnostics:** `/admin/noem-diagnostics`
- **Webhook Logs:** `/admin/webhook-logs`
- **OpenAI Dashboard:** https://platform.openai.com

## 🔄 After Configuration

Once everything is set up correctly:

1. Your AI Coach will work seamlessly
2. Webhooks will receive events properly
3. Module completion tracking will function
4. Hybrid AI will provide fallback support
5. Native widget will open/close correctly

Test everything thoroughly in development before deploying to production!

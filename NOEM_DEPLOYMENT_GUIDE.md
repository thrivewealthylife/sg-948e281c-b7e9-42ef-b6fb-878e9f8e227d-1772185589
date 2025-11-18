
# Noem & OpenAI Deployment Guide for Thrive Wealthy Life

## 🚨 Current Deployment Issues

### **Issue 1: Invalid Noem Agent ID**
**Problem:** The `.env.local` file contains a placeholder value:
```
NEXT_PUBLIC_NOEM_AI_AGENT_ID=REPLACE_WITH_ACTUAL_BOT_ID_FROM_NOEM_DASHBOARD
```

**Solution:**
1. Go to [app.noem.ai](https://app.noem.ai)
2. Navigate to your TWL AI Coach bot
3. Find the **"Bot ID"** or **"Agent ID"** field (alphanumeric string like `agent_abc123xyz`)
4. Copy the actual Bot ID
5. Replace the placeholder in `.env.local` with the real value

**How to verify:**
- Agent ID should be alphanumeric (letters, numbers, hyphens, underscores)
- Should NOT be a human-readable name like "TWL AI Coach"
- Should be 10-50 characters long

### **Issue 2: Placeholder OpenAI API Key**
**Problem:** The OpenAI API key is set to:
```
NEXT_PUBLIC_OPENAI_API_KEY=sk-your-actual-openai-api-key-here
```

**Solution:**
1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create a new API key or use an existing one
3. Copy the key (starts with `sk-`)
4. Replace the placeholder in `.env.local` with your actual key

### **Issue 3: Webhook Secret Not Configured**
**Problem:** Webhook secret is set to placeholder:
```
NOEM_WEBHOOK_SECRET=your-webhook-secret-here
```

**Solution:**
1. Generate a strong random secret (32+ characters)
2. Update `.env.local` with the secret
3. Configure the same secret in your Noem webhook settings

---

## ✅ Step-by-Step Setup Process

### **Step 1: Noem AI Configuration**

1. **Get Your Noem Credentials:**
   - API Key: Found in Noem dashboard → Settings → API Keys
   - Bot ID: Found in your bot's settings (NOT the bot name!)

2. **Update Environment Variables:**
   ```bash
   # .env.local
   NEXT_PUBLIC_NOEM_AI_API_KEY=your_actual_api_key_here
   NEXT_PUBLIC_NOEM_AI_AGENT_ID=agent_abc123xyz  # Real bot ID
   NOEM_WEBHOOK_SECRET=generate_a_secure_random_32char_string
   ```

3. **Configure Webhooks in Noem Dashboard:**
   - Callback URL: `https://your-domain.com/api/webhooks/noem-callback`
   - Module Complete URL: `https://your-domain.com/api/webhooks/noem-module-complete`
   - Webhook Secret: (same as in `.env.local`)

### **Step 2: OpenAI Configuration**

1. **Get Your OpenAI API Key:**
   - Visit [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
   - Create new key or use existing one

2. **Update Environment Variables:**
   ```bash
   # .env.local
   NEXT_PUBLIC_OPENAI_API_KEY=sk-your_actual_openai_key_here
   OPENAI_API_KEY=sk-your_actual_openai_key_here  # Same value
   NEXT_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview
   ```

### **Step 3: Configure Agent Instructions (Admin Only)**

1. **Navigate to AI Workspace:**
   - Go to `/ai-workspace` (admin access required)
   - Click on "Agents" tab

2. **Select Pillar to Configure:**
   - Choose a pillar from the dropdown (e.g., "Master Your Mind")
   - This will load the agent configuration editor

3. **Fill in the 10-Section Framework:**
   Each section defines how the AI coach behaves:
   - **1. Identity & Role**: Who is this AI coach?
   - **2. Core Mission**: What's their primary purpose?
   - **3. Coaching Style**: How should they interact?
   - **4. Key Principles**: Foundational principles
   - **5. Conversation Flow**: How to structure conversations
   - **6. Response Patterns**: What patterns to follow
   - **7. Tools & Practices**: What to recommend
   - **8. Language & Tone**: Communication style
   - **9. Boundaries & Safety**: Limits and guidelines
   - **10. Success Metrics**: How to measure success

4. **Save Configuration:**
   - Click "Save Agent Configuration"
   - These instructions will apply to ALL users for that pillar

### **Step 4: Duplicate Agents (Time-Saver)**

1. **Find a Configured Agent:**
   - Scroll to "Agent Status Overview" in AI Workspace
   - Find an agent that's already configured

2. **Click "Duplicate":**
   - Select target pillar from the prompt
   - Agent sections will be pre-filled with copied content

3. **Make Adjustments:**
   - Tweak the instructions for the new pillar
   - Save the new agent configuration

### **Step 5: Test Your Configuration**

1. **Use AI Workspace Testing Tools:**
   - Go to "Testing" tab
   - Click "Test Noem AI" and "Test OpenAI"
   - Verify both connections work

2. **Test Live Coaching:**
   - Navigate to `/ai-coach`
   - Send a test message
   - Verify the AI responds correctly

3. **Run Deployment Checks:**
   - AI Workspace → Testing tab
   - Click "Run Deployment Checks"
   - Verify all checks pass

---

## 🔧 Troubleshooting

### **Noem Connection Fails**
- ✅ Verify Bot ID is alphanumeric (not human-readable name)
- ✅ Check API key is correct and active
- ✅ Ensure bot is published in Noem dashboard
- ✅ Restart Next.js server after env changes

### **OpenAI Connection Fails**
- ✅ Verify API key starts with `sk-`
- ✅ Check OpenAI account has credits
- ✅ Ensure correct model name (gpt-4-turbo-preview)
- ✅ Restart server after env changes

### **Webhooks Not Working**
- ✅ Verify webhook URLs in Noem dashboard
- ✅ Check webhook secret matches in both places
- ✅ Test webhook endpoints manually
- ✅ Check webhook logs: `/admin/webhook-logs`

### **Agent Instructions Not Loading**
- ✅ Verify user is admin (only admins can configure)
- ✅ Check database connection
- ✅ Ensure agent was saved successfully
- ✅ Try refreshing the page

---

## 📊 Architecture Overview

### **AI Provider Selection (Hybrid Mode)**
```
User Message
    ↓
Hybrid AI Service
    ↓
Try Noem AI First (if configured)
    ↓ (if fails)
Fallback to OpenAI
    ↓
Load Pillar Agent Instructions from Database
    ↓
Generate Response
    ↓
Return to User
```

### **Admin-Controlled Agent System**
```
Admin (AI Workspace)
    ↓
Configure Agent Instructions (10 sections)
    ↓
Save to Database (pillar_agents + pillar_agent_sections)
    ↓
ALL Users Get Same Instructions
    ↓
No User Customization Allowed
```

### **Knowledge Base Integration**
```
User Asks Pillar-Specific Question
    ↓
AI Grounding Service
    ↓
Load Relevant Lessons from Published Courses
    ↓
Combine Agent Instructions + Course Content
    ↓
AI Generates Grounded Response
    ↓
Cites Sources (Module → Lesson)
```

---

## 🎯 Best Practices

1. **Start with One Pillar:**
   - Configure your best pillar first (e.g., "Master Your Mind")
   - Test thoroughly before moving to others

2. **Use Duplication:**
   - Once you have one good agent, duplicate it
   - Make pillar-specific tweaks rather than starting from scratch

3. **Keep Instructions Clear:**
   - Be specific and actionable
   - Use plain language
   - Include examples when helpful

4. **Test After Changes:**
   - Always test after configuring new agents
   - Use AI Workspace testing tools
   - Verify live coaching works correctly

5. **Monitor Performance:**
   - Check webhook logs regularly
   - Review AI coaching session logs
   - Adjust instructions based on user feedback

---

## 📞 Support Resources

- **Noem Documentation**: [docs.noem.ai](https://docs.noem.ai)
- **OpenAI Documentation**: [platform.openai.com/docs](https://platform.openai.com/docs)
- **TWL Admin Dashboard**: `/admin`
- **AI Workspace**: `/ai-workspace`
- **Webhook Logs**: `/admin/webhook-logs`
- **Diagnostics**: `/admin/noem-diagnostics`

---

## ⚡ Quick Reference

### **Required Environment Variables**
```bash
# Noem AI
NEXT_PUBLIC_NOEM_AI_API_KEY=<your_noem_api_key>
NEXT_PUBLIC_NOEM_AI_AGENT_ID=<actual_bot_id_not_name>
NOEM_WEBHOOK_SECRET=<32_char_random_string>

# OpenAI
NEXT_PUBLIC_OPENAI_API_KEY=sk-<your_openai_key>
OPENAI_API_KEY=sk-<your_openai_key>
NEXT_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview

# AI Provider Mode
NEXT_PUBLIC_AI_PROVIDER=hybrid  # hybrid | noem | openai
```

### **Important URLs**
- AI Workspace: `https://your-domain.com/ai-workspace`
- AI Coach (Test): `https://your-domain.com/ai-coach`
- Webhook Logs: `https://your-domain.com/admin/webhook-logs`
- Diagnostics: `https://your-domain.com/admin/noem-diagnostics`

### **Webhook Endpoints**
- Noem Callback: `https://your-domain.com/api/webhooks/noem-callback`
- Module Complete: `https://your-domain.com/api/webhooks/noem-module-complete`

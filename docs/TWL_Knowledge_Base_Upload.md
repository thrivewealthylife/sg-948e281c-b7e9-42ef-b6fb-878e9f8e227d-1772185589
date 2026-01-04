# TWL AI Coach - ElevenLabs Knowledge Base Setup

## Required Documents to Upload

Upload these documents to your ElevenLabs Conversational AI agent's Knowledge Base:

### 1. **System Prompt** (Primary)
- File: `TWL_Agent_System_Prompt.md`
- Purpose: Defines personality, tone, conversation flow, boundaries
- Priority: **CRITICAL** - This is the foundation

### 2. **Meditation Library** (Reference)
- File: `TWL_Meditation_Library.md`
- Purpose: Specific scripts, techniques, guidance phrases
- Priority: **HIGH** - Core practice content

### 3. **Six Pillars Framework** (Context)
- File: `TWL_Six_Pillars.md` (create from project docs)
- Purpose: Understanding user needs, suggesting appropriate practices
- Priority: **MEDIUM** - Helps with context switching

### 4. **Brand Voice & Examples** (Optional)
- File: Existing `TWL_AI_COACH_TRAINING_GUIDE.md`
- Purpose: Additional context on brand tone and examples
- Priority: **LOW** - Supplementary

---

## Configuration Steps

### Step 1: Create Agent in ElevenLabs
1. Go to https://elevenlabs.io/conversational-ai
2. Click **"Create New Agent"**
3. Configure basic settings:
   ```
   Name: TWL AI Coach (English - Female)
   Description: Thrive Wealthy Life voice coaching for meditation, affirmation, and transformation
   ```

### Step 2: Upload Knowledge Base
1. In agent settings, find **"Knowledge Base"** section
2. Upload documents in this order:
   - `TWL_Agent_System_Prompt.md` (main instructions)
   - `TWL_Meditation_Library.md` (practice scripts)
   - `TWL_Six_Pillars.md` (framework context)
   - `TWL_AI_COACH_TRAINING_GUIDE.md` (supplementary)

### Step 3: Configure Voice Settings
1. Select voice: Choose from ElevenLabs library or use your custom voice
2. Language: English (en-US)
3. Speaking rate: Normal (or slightly slower for meditation)
4. Stability: 70-80% (for natural, expressive speech)
5. Similarity: 70-80% (for consistency)

### Step 4: Advanced Settings
```
Enable Interruptions: YES (allow natural turn-taking)
Response Delay: Minimal (for real-time feel)
Turn-Taking: Natural (let agent decide when to speak)
Context Window: Maximum available
```

### Step 5: Test & Refine
1. Use built-in testing interface
2. Test scenarios:
   - "I'm feeling stressed" → Should offer breathing/meditation
   - "I want to work on my money mindset" → Should offer wealth practices
   - "I need confidence" → Should offer affirmations
   - "I can't sleep" → Should offer sleep meditation

3. Iterate on Knowledge Base if responses aren't aligned

---

## Agent Configuration Per Language

Create separate agents for each language/gender combination:

### English - Female
- Agent Name: `TWL AI Coach (EN-F)`
- Voice: [Your selected female English voice]
- Knowledge Base: English versions of all docs

### English - Male
- Agent Name: `TWL AI Coach (EN-M)`
- Voice: [Your selected male English voice]
- Knowledge Base: Same English docs

### French - Female
- Agent Name: `TWL AI Coach (FR-F)`
- Voice: [French female voice]
- Knowledge Base: **Translated French versions** (translate all docs)

### French - Male
- Agent Name: `TWL AI Coach (FR-M)`
- Voice: [French male voice]
- Knowledge Base: Translated French versions

### Spanish - Female
- Agent Name: `TWL AI Coach (ES-F)`
- Voice: [Spanish female voice]
- Knowledge Base: **Translated Spanish versions**

### Spanish - Male
- Agent Name: `TWL AI Coach (ES-M)`
- Voice: [Spanish male voice]
- Knowledge Base: Translated Spanish versions

### Arabic - Female
- Agent Name: `TWL AI Coach (AR-F)`
- Voice: [Arabic female voice]
- Knowledge Base: **Translated Arabic versions**

### Arabic - Male
- Agent Name: `TWL AI Coach (AR-M)`
- Voice: [Arabic male voice]
- Knowledge Base: Translated Arabic versions

---

## Database Update

After creating each agent, update your `voice_profiles` table with the Agent ID:

```sql
-- Example: Update English Female profile
UPDATE voice_profiles 
SET 
  agent_id = 'your_elevenlabs_agent_id_here',
  updated_at = NOW()
WHERE 
  language = 'en' 
  AND gender = 'female';

-- Repeat for all language/gender combinations
```

---

## Testing Checklist

For each agent, verify:

- [ ] Responds within 2-3 seconds
- [ ] Uses warm, empathetic tone
- [ ] Offers appropriate practices based on user need
- [ ] Guides meditation/affirmation with clear instructions
- [ ] Uses user's name naturally
- [ ] Asks before starting practices
- [ ] Checks in after practices
- [ ] Handles interruptions smoothly
- [ ] Stays in character (doesn't break into generic AI)
- [ ] Respects boundaries (no medical/therapeutic advice)

---

## Maintenance & Updates

### When to Update Knowledge Base:
- New meditation practices added
- Coaching methodology changes
- User feedback indicates gaps
- New features/practices launched

### How to Update:
1. Edit source documents
2. Re-upload to ElevenLabs agent
3. Test changes
4. Monitor first few user sessions

### Version Control:
Keep a changelog of major updates to knowledge base:
```
Version 1.0 (2026-01-04):
- Initial system prompt
- Core meditation library
- Six pillars framework

Version 1.1 (TBD):
- Added visualization scripts
- Expanded affirmation examples
- Refined tone for shorter responses
```

---

## Troubleshooting

### Agent Responds Too Slowly
- Check: Response delay setting in ElevenLabs
- Check: Internet connection stability
- Check: Agent server region (use closest to users)

### Agent Doesn't Follow Instructions
- Verify: System prompt is uploaded correctly
- Simplify: Remove conflicting instructions
- Test: Specific scenarios one by one

### Agent Sounds Too Robotic
- Adjust: Voice stability (lower for more expression)
- Adjust: Speaking rate (slightly slower often sounds more natural)
- Consider: Different voice selection

### Agent Breaks Character
- Strengthen: System prompt identity section
- Add: More examples of in-character responses
- Remove: Generic AI language from knowledge base

---

## Cost Considerations

### ElevenLabs Conversational AI Pricing:
- Check current pricing: https://elevenlabs.io/pricing
- Typically charged per minute of conversation
- Consider: Volume discounts for high usage

### Optimization Tips:
- Encourage users to use practices they find most effective (reduce trial time)
- Cache common responses where possible (though agent handles this)
- Monitor usage patterns to predict costs

---

## Next Steps

1. ✅ Create first agent (English - Female)
2. ✅ Upload knowledge base documents
3. ✅ Configure voice and settings
4. ✅ Test thoroughly with different scenarios
5. ✅ Update database with Agent ID
6. ✅ Deploy to production (update voice profiles)
7. ✅ Monitor first user sessions closely
8. ✅ Gather feedback and iterate
9. ✅ Create additional language/gender agents
10. ✅ Scale and optimize

---

**Expected Result:** Real-time voice coaching (<2s latency) with full TWL brand knowledge and methodology, creating natural, supportive conversations that guide users through transformative practices.
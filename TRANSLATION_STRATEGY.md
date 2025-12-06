# Translation Strategy for Dynamic Content

## Overview
This document explains how to handle translations for different types of content in the application.

---

## 1. Static/Template-Based Content (Current System)

**Use for:** Buttons, labels, structured messages, predictable responses

**Location:** `src/locales/{lang}/common.json`

**Implementation:**
```typescript
// In component
const { t } = useI18n();
t('home.greeting.morning'); // "Good Morning" / "Bonjour"
t('home.contextual.activeSession.secondary', { count: 5 }); // "5 more steps..."
```

**Best for:**
- Navigation labels
- Button text
- Form labels
- Error messages
- Structured feedback with variables

---

## 2. AI-Generated Content (Recommended for Dynamic Feedback)

**Use for:** Personalized coaching messages, milestone celebrations, contextual guidance

**Implementation:**

### Step 1: Pass User Language to AI Service
```typescript
// In AI chat/coaching components
const { language } = useI18n();

// When calling AI service
await pillarAgentService.buildGroundedSystemPrompt(
  agent,
  userName,
  pillarId,
  language // 'en' | 'fr' | 'es' | 'ar'
);
```

### Step 2: AI Responds in User's Language
The system prompt includes language instructions, so AI generates content directly in the target language:

```typescript
// System prompt includes:
"You must respond in French. All your messages, feedback, and guidance should be in French."
```

**Best for:**
- Personalized milestone messages
- AI coaching responses
- Context-aware feedback
- Dynamic motivational messages
- User-specific insights

---

## 3. Hybrid Approach (Recommended)

Combine both strategies for optimal UX:

### Homepage Example:
```typescript
// Static elements: Use translation files
<Button>{t('common.getStarted')}</Button>
<h1>{t('home.greeting.morning')}, {userName}</h1>

// Dynamic AI feedback: Pass language to AI
const aiMessage = await generateMotivationalMessage(
  userProgress, 
  userMood, 
  language // AI generates in user's language
);
```

---

## 4. When to Use Which Approach

| Content Type | Approach | Why |
|--------------|----------|-----|
| Navigation labels | Translation files | Fixed text, consistent |
| Button CTAs | Translation files | Simple, fast, predictable |
| Form validation | Translation files | Structured error messages |
| Mood selector options | Translation files | Fixed list of options |
| AI coaching messages | Multilingual prompts | Dynamic, personalized, context-aware |
| Milestone celebrations | Multilingual prompts | Unique to user's journey |
| Contextual feedback | Both | Structure from files, details from AI |

---

## 5. Implementation Guidelines

### For Developers:

1. **Static Content Checklist:**
   - [ ] Is this text fixed/predictable?
   - [ ] Will it be the same for all users in similar situations?
   - [ ] Can it be structured with simple variables?
   → Use translation files

2. **AI-Generated Content Checklist:**
   - [ ] Does this need to be unique to the user's context?
   - [ ] Will it reference user's specific progress/mood/achievements?
   - [ ] Does it need natural, conversational tone?
   → Use multilingual AI prompts

### Language Parameter Usage:
```typescript
// Get user's language
const { language } = useI18n();

// Pass to AI services
await openAiService.chat(messages, {
  systemPrompt: await pillarAgentService.buildGroundedSystemPrompt(
    agent,
    userName,
    pillarId,
    language // Critical for multilingual responses
  )
});
```

---

## 6. Future Enhancements

### Planned Features:
- [ ] Language detection from user behavior
- [ ] Auto-translation fallback for unsupported languages
- [ ] Translation quality monitoring for AI responses
- [ ] Hybrid templates with AI enhancement

### Potential Integration:
```typescript
// Future: AI + Template hybrid
const template = t('home.milestone.celebration', { 
  achievement: '{{achievement}}' 
});

const aiEnhanced = await enhanceWithAI(template, {
  userContext,
  language
});
```

---

## 7. Testing Strategy

### Test Cases:
1. **Language Switching:** Verify all static content updates
2. **AI Consistency:** Ensure AI maintains language throughout session
3. **Mixed Content:** Check hybrid pages render correctly
4. **Fallbacks:** Test behavior when translations missing

### Example Test:
```typescript
// Switch language
await switchLanguage('fr');

// Start AI conversation
const response = await aiCoach.chat("Comment puis-je améliorer?");

// Verify:
// ✓ UI labels in French
// ✓ AI response in French
// ✓ No language mixing
```

---

## 8. Performance Considerations

**Translation Files (Fast):**
- Instant lookup
- No API calls
- Minimal token cost

**AI-Generated (Flexible):**
- Slight latency (+0.5-1s)
- Token cost per generation
- Highly personalized

**Recommendation:** Use translation files for frequent, repeated content. Use AI for unique, high-value personalization.

---

## Summary

**Rule of Thumb:**
- **Buttons, labels, menus** → Translation files
- **AI coaching, personalized feedback** → Multilingual prompts
- **Complex pages** → Hybrid approach

This strategy balances performance, cost, and user experience while supporting true multilingual personalization.
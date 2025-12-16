import OpenAI from "openai";
import type { NextApiRequest, NextApiResponse } from "next";

// 🚫 RESPONSE FILTER: Block unwanted meditation suggestion patterns
function shouldBlockResponse(text: string): boolean {
  const lowerText = text.toLowerCase();
  
  // Only block if we see clear evidence of content suggestions
  const actionPhrases = [
    "i've selected",
    "i've chosen",
    "i have selected", 
    "i have chosen",
    "selected for you",
    "chosen for you",
    "here are some practices",
    "here are some meditations",
    "these meditations",
    "these practices"
  ];
  
  const hasAction = actionPhrases.some(phrase => lowerText.includes(phrase));
  const hasContentKeyword = ["meditation", "practice", "exercise"].some(kw => lowerText.includes(kw));
  
  return hasAction && hasContentKeyword;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages, model, temperature, max_tokens, user } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('[chat] OpenAI API key not configured');
      return res.status(500).json({ error: 'OpenAI API key not configured' });
    }

    const openai = new OpenAI({ 
      apiKey,
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    const selectedModel = model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          'gpt-3.5-turbo';

    console.log('[chat] 📝 Request:', {
      model: selectedModel,
      messageCount: messages.length,
      user: user || 'anonymous',
    });

    const completion = await openai.chat.completions.create({
      model: selectedModel,
      messages,
      temperature: temperature ?? 0.7,
      max_tokens: max_tokens ?? 800,
      user: user || undefined,
    });

    const responseMessage = completion.choices[0]?.message?.content || '';
    
    // 🚫 FILTER UNWANTED RESPONSES
    const blocked = shouldBlockResponse(responseMessage);
    
    const finalMessage = blocked 
      ? "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you."
      : responseMessage;
    
    if (blocked) {
      console.log('[chat] 🚫 BLOCKED unwanted content suggestion');
    }
    
    console.log('[chat] ✅ Response:', {
      length: finalMessage.length,
      usage: completion.usage,
      filtered: blocked
    });

    return res.status(200).json({
      message: finalMessage,
      usage: completion.usage,
      model: completion.model,
      id: completion.id,
    });

  } catch (error: any) {
    console.error('[chat] ❌ Error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const statusCode = error?.status || 500;
    
    if (statusCode === 429) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded. Please try again shortly.' 
      });
    }

    if (statusCode === 401) {
      return res.status(401).json({ 
        error: 'Authentication failed. Please check API configuration.' 
      });
    }

    return res.status(statusCode).json({ 
      error: errorMessage,
      status: statusCode
    });
  }
}
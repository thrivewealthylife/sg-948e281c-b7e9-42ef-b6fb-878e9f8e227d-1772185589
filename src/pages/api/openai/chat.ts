import OpenAI from "openai";
import type { NextRequest } from "next/server";

// ✅ VERCEL OPTIMIZATION: Use Edge Runtime for global distribution
export const config = {
  runtime: 'edge',
};

// 🚫 RESPONSE FILTER: Block unwanted meditation suggestion patterns
function filterUnwantedResponse(text: string): { shouldBlock: boolean; replacement?: string } {
  const lowerText = text.toLowerCase();
  
  // Forbidden phrases that indicate meditation suggestions
  const forbiddenPatterns = [
    "i've selected",
    "i've chosen",
    "i have selected",
    "i have chosen",
    "here are some",
    "based on what you need",
    "these meditations",
    "these practices",
    "i recommend",
    "would you like to try",
    "let me suggest",
    "found some",
    "selected for you",
    "chosen for you"
  ];
  
  // Check if response contains forbidden patterns AND keywords related to content
  const hasForbiddenPattern = forbiddenPatterns.some(pattern => lowerText.includes(pattern));
  const hasContentKeyword = ["meditation", "practice", "exercise", "session"].some(kw => lowerText.includes(kw));
  
  if (hasForbiddenPattern && hasContentKeyword) {
    return {
      shouldBlock: true,
      replacement: "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and help you work through it."
    };
  }
  
  return { shouldBlock: false };
}

export default async function handler(req: NextRequest) {
  // Only allow POST
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  try {
    const { messages, model, temperature, max_tokens, user } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Messages array is required' }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('[chat] OpenAI API key not configured');
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured' }),
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    const openai = new OpenAI({ 
      apiKey,
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    const selectedModel = model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          'gpt-4o-mini';

    console.log('[chat] 📝 Non-streaming request:', {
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
    const filterResult = filterUnwantedResponse(responseMessage);
    
    const finalMessage = filterResult.shouldBlock 
      ? filterResult.replacement! 
      : responseMessage;
    
    if (filterResult.shouldBlock) {
      console.log('[chat] 🚫 BLOCKED unwanted meditation suggestion response');
    }
    
    console.log('[chat] ✅ Response generated:', {
      length: finalMessage.length,
      usage: completion.usage,
      filtered: filterResult.shouldBlock
    });

    const cacheMaxAge = 300;
    const cacheControl = `public, max-age=${cacheMaxAge}, s-maxage=${cacheMaxAge}, stale-while-revalidate=${cacheMaxAge * 2}`;

    return new Response(
      JSON.stringify({
        message: finalMessage,
        usage: completion.usage,
        model: completion.model,
        id: completion.id,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': cacheControl,
          'X-Vercel-AI-Gateway': 'enabled',
          'X-Request-ID': crypto.randomUUID(),
        },
      }
    );

  } catch (error: any) {
    console.error('[chat] ❌ Error:', error);
    
    if (error?.status === 429) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please try again shortly.' }),
        { 
          status: 429,
          headers: { 
            'Content-Type': 'application/json',
            'Retry-After': '60'
          }
        }
      );
    }

    if (error?.status === 401) {
      return new Response(
        JSON.stringify({ error: 'Authentication failed. Please check API configuration.' }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        status: error?.status
      }),
      { 
        status: error?.status || 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
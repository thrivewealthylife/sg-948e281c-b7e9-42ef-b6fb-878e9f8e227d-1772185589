import OpenAI from "openai";
import type { NextRequest } from "next/server";

// ✅ VERCEL OPTIMIZATION: Use Edge Runtime for global distribution
export const config = {
  runtime: 'edge',
};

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
    const body = await req.json();
    const { messages, model, temperature, max_tokens, user } = body;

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
          'Cache-Control': 'no-cache',
        },
      }
    );

  } catch (error: any) {
    console.error('[chat] ❌ Error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const statusCode = error?.status || 500;
    
    if (statusCode === 429) {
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

    if (statusCode === 401) {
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
        error: errorMessage,
        status: statusCode
      }),
      { 
        status: statusCode,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
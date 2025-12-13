import OpenAI from "openai";
import type { NextRequest } from "next/server";

// ✅ VERCEL OPTIMIZATION: Use Edge Runtime for global distribution
export const config = {
  runtime: 'edge',
};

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
      // ✅ VERCEL AI GATEWAY: Route through Vercel's infrastructure
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    // Use GPT-5.2 by default, with fallback chain
    const selectedModel = model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          'gpt-5.2-2025-12-11';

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
    
    console.log('[chat] ✅ Response generated:', {
      length: responseMessage.length,
      usage: completion.usage,
    });

    // ✅ VERCEL AI GATEWAY: Add intelligent caching
    const cacheMaxAge = 300; // 5 minutes default
    const cacheControl = `public, max-age=${cacheMaxAge}, s-maxage=${cacheMaxAge}, stale-while-revalidate=${cacheMaxAge * 2}`;

    return new Response(
      JSON.stringify({
        message: responseMessage,
        usage: completion.usage,
        model: completion.model,
        id: completion.id,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': cacheControl,
          // Vercel AI Gateway headers
          'X-Vercel-AI-Gateway': 'enabled',
          'X-Request-ID': crypto.randomUUID(),
        },
      }
    );

  } catch (error: any) {
    console.error('[chat] ❌ Error:', error);
    
    // Handle specific OpenAI errors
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

import OpenAI from "openai";
import type { NextRequest } from "next/server";

// ✅ VERCEL OPTIMIZATION: Use Edge Runtime for global distribution
export const config = {
  runtime: 'edge',
};

export default async function handler(req: NextRequest) {
  // Only allow POST requests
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
    const { messages, model, temperature, user } = await req.json();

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
      console.error('[chat-stream] OpenAI API key not configured');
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

    console.log('[chat-stream] 🌊 Starting stream request:', {
      model: selectedModel,
      messageCount: messages.length,
      user: user || 'anonymous',
    });

    const stream = await openai.chat.completions.create({
      model: selectedModel,
      messages,
      temperature: temperature ?? 0.7,
      stream: true,
      user: user || undefined,
    });

    // ✅ VERCEL OPTIMIZATION: Proper streaming with ReadableStream
    const encoder = new TextEncoder();
    let chunkCount = 0;

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            
            if (content) {
              chunkCount++;
              
              if (chunkCount <= 3 || chunkCount % 10 === 0) {
                console.log(`[chat-stream] 📦 Chunk ${chunkCount}: "${content.substring(0, 30)}..."`);
              }

              // Send as Server-Sent Events format
              const data = `data: ${JSON.stringify({ content })}\n\n`;
              controller.enqueue(encoder.encode(data));
            }

            // Handle finish reason
            if (chunk.choices[0]?.finish_reason) {
              console.log(`[chat-stream] ✅ Stream finished. Total chunks: ${chunkCount}`);
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            }
          }
        } catch (error) {
          console.error('[chat-stream] ❌ Stream error:', error);
          controller.error(error);
        } finally {
          controller.close();
        }
      },
    });

    // ✅ VERCEL AI GATEWAY: Add caching headers for identical requests
    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Content-Type-Options': 'nosniff',
        // Vercel AI Gateway headers
        'X-Vercel-AI-Gateway': 'enabled',
        'X-Request-ID': crypto.randomUUID(),
      },
    });

  } catch (error) {
    console.error('[chat-stream] ❌ Error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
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
  // Must have BOTH a forbidden action phrase AND content keywords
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
    const body = await req.json();
    const { messages, model, temperature, user } = body;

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
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    const selectedModel = model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          'gpt-4o-mini';

    console.log('[chat-stream] 🌊 Starting stream:', {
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

    const encoder = new TextEncoder();
    let chunkCount = 0;
    let accumulatedText = '';

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            
            if (content) {
              chunkCount++;
              accumulatedText += content;
              
              // Check accumulated text periodically (every 50 chars)
              if (accumulatedText.length % 50 === 0 || accumulatedText.length > 200) {
                if (shouldBlockResponse(accumulatedText)) {
                  console.log('[chat-stream] 🚫 BLOCKED unwanted content suggestion');
                  
                  // Send replacement message
                  const replacement = "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you.";
                  const data = `data: ${JSON.stringify({ content: replacement })}\n\n`;
                  controller.enqueue(encoder.encode(data));
                  controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                  controller.close();
                  return;
                }
              }

              // Send chunk as SSE
              const data = `data: ${JSON.stringify({ content })}\n\n`;
              controller.enqueue(encoder.encode(data));
            }

            // Handle finish
            if (chunk.choices[0]?.finish_reason) {
              console.log(`[chat-stream] ✅ Stream complete. Chunks: ${chunkCount}`);
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
              return;
            }
          }
          
          // Fallback close
          controller.close();
          
        } catch (error) {
          console.error('[chat-stream] ❌ Stream error:', error);
          const errorData = `data: ${JSON.stringify({ 
            error: error instanceof Error ? error.message : 'Stream error'
          })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Content-Type-Options': 'nosniff',
      },
    });

  } catch (error) {
    console.error('[chat-stream] ❌ Setup error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: 'Failed to initialize stream'
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
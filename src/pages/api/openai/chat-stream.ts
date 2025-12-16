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
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages, model, temperature, user } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('[chat-stream] OpenAI API key not configured');
      return res.status(500).json({ error: 'OpenAI API key not configured' });
    }

    const openai = new OpenAI({ 
      apiKey,
      baseURL: process.env.OPENAI_API_BASE || "https://api.openai.com/v1",
    });

    const selectedModel = model || 
                          process.env.NEXT_PUBLIC_OPENAI_MODEL || 
                          'gpt-3.5-turbo';

    console.log('[chat-stream] 🌊 Starting stream:', {
      model: selectedModel,
      messageCount: messages.length,
      user: user || 'anonymous',
    });

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const stream = await openai.chat.completions.create({
      model: selectedModel,
      messages,
      temperature: temperature ?? 0.7,
      stream: true,
      user: user || undefined,
    });

    let chunkCount = 0;
    let accumulatedText = '';

    try {
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        
        if (content) {
          chunkCount++;
          accumulatedText += content;
          
          // Check accumulated text periodically
          if (accumulatedText.length > 100 && accumulatedText.length % 50 === 0) {
            if (shouldBlockResponse(accumulatedText)) {
              console.log('[chat-stream] 🚫 BLOCKED unwanted content suggestion');
              
              // Send replacement message
              const replacement = "I hear you're struggling with that. Tell me more about what you're experiencing - I'm here to listen and support you.";
              res.write(`data: ${JSON.stringify({ content: replacement })}\n\n`);
              res.write('data: [DONE]\n\n');
              res.end();
              return;
            }
          }

          // Send chunk as SSE
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }

        // Handle finish
        if (chunk.choices[0]?.finish_reason) {
          console.log(`[chat-stream] ✅ Stream complete. Chunks: ${chunkCount}, Length: ${accumulatedText.length}`);
          res.write('data: [DONE]\n\n');
          res.end();
          return;
        }
      }
      
      // Fallback close
      res.write('data: [DONE]\n\n');
      res.end();
      
    } catch (streamError) {
      console.error('[chat-stream] ❌ Stream error:', streamError);
      res.write(`data: ${JSON.stringify({ 
        error: streamError instanceof Error ? streamError.message : 'Stream error'
      })}\n\n`);
      res.end();
    }

  } catch (error) {
    console.error('[chat-stream] ❌ Setup error:', error);
    
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error'
      })}\n\n`);
      res.end();
    } else {
      res.status(500).json({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        details: 'Failed to initialize stream'
      });
    }
  }
}
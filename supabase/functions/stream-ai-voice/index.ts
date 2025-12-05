import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface StreamRequest {
  message: string;
  userId: string;
  conversationHistory?: Array<{ role: string; content: string }>;
  meditationMode?: boolean;
  ttsProvider?: "openai" | "elevenlabs" | "none";
  voiceName?: string;
}

interface SentenceChunk {
  text: string;
  isMeditation: boolean;
  isQuestion: boolean;
  timestamp: number;
}

/**
 * Smart sentence detector with meditation awareness
 * Returns complete sentences ready for TTS
 */
function extractCompleteSentences(
  buffer: string,
  meditationMode: boolean
): { sentences: SentenceChunk[]; remaining: string } {
  const sentences: SentenceChunk[] = [];
  let remaining = buffer;

  // Meditation keywords trigger slower, more deliberate speech
  const meditationKeywords = /\b(breathe|relax|let go|feel|notice|imagine|visualize|embrace|release|peace|calm|center|ground|present)\b/i;

  // Match sentence-ending punctuation
  const sentenceRegex = /[^.!?]+[.!?]+(?:\s+|$)/g;
  let match;
  let lastIndex = 0;

  while ((match = sentenceRegex.exec(buffer)) !== null) {
    const sentence = match[0].trim();
    
    if (sentence.length > 5) { // Ignore very short fragments
      const isQuestion = sentence.includes("?");
      const hasMeditationContent = meditationKeywords.test(sentence);

      sentences.push({
        text: sentence,
        isMeditation: meditationMode || hasMeditationContent,
        isQuestion,
        timestamp: Date.now(),
      });

      lastIndex = match.index + match[0].length;
    }
  }

  remaining = buffer.slice(lastIndex).trim();

  return { sentences, remaining };
}

/**
 * Generate TTS audio for a sentence chunk
 */
async function generateTTSChunk(
  sentence: SentenceChunk,
  provider: "openai" | "elevenlabs",
  voiceName: string,
  openaiKey: string,
  elevenLabsKey: string
): Promise<Uint8Array | null> {
  try {
    // Adjust speed based on meditation mode
    const speed = sentence.isMeditation ? 0.85 : 1.0;

    if (provider === "openai") {
      // OpenAI TTS streaming
      const response = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "tts-1",
          voice: voiceName || "nova",
          input: sentence.text,
          speed,
          response_format: "mp3",
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI TTS failed: ${response.status}`);
      }

      const audioBuffer = await response.arrayBuffer();
      return new Uint8Array(audioBuffer);

    } else {
      // ElevenLabs streaming
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceName}/stream`,
        {
          method: "POST",
          headers: {
            "xi-api-key": elevenLabsKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: sentence.text,
            model_id: "eleven_turbo_v2_5",
            voice_settings: {
              stability: sentence.isMeditation ? 0.8 : 0.5,
              similarity_boost: 0.75,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`ElevenLabs TTS failed: ${response.status}`);
      }

      const audioBuffer = await response.arrayBuffer();
      return new Uint8Array(audioBuffer);
    }
  } catch (error) {
    console.error("[EdgeFunction] TTS generation failed:", error);
    return null;
  }
}

/**
 * Stream OpenAI chat completion
 */
async function* streamOpenAIChat(
  message: string,
  conversationHistory: Array<{ role: string; content: string }>,
  openaiKey: string
): AsyncGenerator<string> {
  const messages = [
    ...conversationHistory,
    { role: "user", content: message },
  ];

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${openaiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4-turbo-preview",
      messages,
      stream: true,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API failed: ${response.status}`);
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    throw new Error("No response body");
  }

  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("
");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        
        if (data === "[DONE]") {
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices[0]?.delta?.content;
          
          if (delta) {
            yield delta;
          }
        } catch (e) {
          console.error("[EdgeFunction] Parse error:", e);
        }
      }
    }
  }
}

/**
 * Main handler - Orchestrates streaming AI + TTS
 */
async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const {
      message,
      userId,
      conversationHistory = [],
      meditationMode = false,
      ttsProvider = "openai",
      voiceName = "nova",
    } = await req.json() as StreamRequest;

    // Validate user
    const { data: profile } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", userId)
      .single();

    if (!profile) {
      return new Response(
        JSON.stringify({ error: "User not found" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get API keys
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    const elevenLabsKey = Deno.env.get("ELEVENLABS_API_KEY");

    if (!openaiKey) {
      throw new Error("OpenAI API key not configured");
    }

    // Create SSE stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let textBuffer = "";
        let fullResponse = "";

        // Helper to send SSE event
        const sendEvent = (type: string, data: any) => {
          const event = `data: ${JSON.stringify({ type, data })}

`;
          controller.enqueue(encoder.encode(event));
        };

        try {
          // Stream AI response
          for await (const chunk of streamOpenAIChat(message, conversationHistory, openaiKey)) {
            textBuffer += chunk;
            fullResponse += chunk;

            // Send partial text
            sendEvent("text", chunk);

            // Check for complete sentences
            const { sentences, remaining } = extractCompleteSentences(
              textBuffer,
              meditationMode
            );

            textBuffer = remaining;

            // Process each complete sentence
            for (const sentence of sentences) {
              // Send sentence completion event
              sendEvent("sentence_complete", {
                text: sentence.text,
                isMeditation: sentence.isMeditation,
                isQuestion: sentence.isQuestion,
              });

              // Generate TTS if enabled
              if (ttsProvider !== "none" && (openaiKey || elevenLabsKey)) {
                const audioData = await generateTTSChunk(
                  sentence,
                  ttsProvider,
                  voiceName,
                  openaiKey!,
                  elevenLabsKey!
                );

                if (audioData) {
                  // Convert to base64 for JSON transport
                  const base64Audio = btoa(
                    String.fromCharCode(...audioData)
                  );

                  sendEvent("audio_chunk", {
                    audio: base64Audio,
                    text: sentence.text,
                    format: "mp3",
                  });
                }
              }

              // Add pause after questions (800ms)
              if (sentence.isQuestion) {
                sendEvent("pause", { duration: 800 });
              }

              // Add breath pause between sentences (200ms for normal, 1000ms for meditation)
              const pauseDuration = sentence.isMeditation ? 1000 : 200;
              sendEvent("pause", { duration: pauseDuration });
            }
          }

          // Process any remaining buffer
          if (textBuffer.trim()) {
            sendEvent("sentence_complete", {
              text: textBuffer.trim(),
              isMeditation: meditationMode,
              isQuestion: false,
            });

            if (ttsProvider !== "none" && (openaiKey || elevenLabsKey)) {
              const finalChunk: SentenceChunk = {
                text: textBuffer.trim(),
                isMeditation: meditationMode,
                isQuestion: false,
                timestamp: Date.now(),
              };

              const audioData = await generateTTSChunk(
                finalChunk,
                ttsProvider,
                voiceName,
                openaiKey!,
                elevenLabsKey!
              );

              if (audioData) {
                const base64Audio = btoa(
                  String.fromCharCode(...audioData)
                );

                sendEvent("audio_chunk", {
                  audio: base64Audio,
                  text: finalChunk.text,
                  format: "mp3",
                });
              }
            }
          }

          // Send completion event
          sendEvent("complete", { fullResponse });

        } catch (error) {
          console.error("[EdgeFunction] Stream error:", error);
          sendEvent("error", { message: error.message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });

  } catch (error) {
    console.error("[EdgeFunction] Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
}

serve(handler);
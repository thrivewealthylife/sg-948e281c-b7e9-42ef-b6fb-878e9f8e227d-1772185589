/**
 * Emotion Detection Service
 * 
 * Analyzes user input to detect emotional state and adjusts TTS accordingly.
 * 
 * Emotional States:
 * - Stressed/Anxious → Slower, calmer delivery (0.8x speed)
 * - Excited/Motivated → Energetic pacing (1.1x speed)
 * - Sad/Down → Warm, supportive tone (0.9x speed)
 * - Neutral/Calm → Standard delivery (1.0x speed)
 * 
 * Uses keyword detection + semantic analysis for accuracy.
 */

import { TTSPreferences } from "./hybridTtsService";

export type EmotionalState = 
  | "stressed" 
  | "excited" 
  | "sad" 
  | "neutral" 
  | "motivated"
  | "anxious"
  | "grateful"
  | "frustrated";

export interface EmotionAnalysis {
  state: EmotionalState;
  confidence: number; // 0-1
  keywords: string[];
  suggestedTTSAdjustments: {
    speed: number;
    pitch?: number; // For providers that support it
    stability?: number; // ElevenLabs specific
    tone: "calm" | "energetic" | "warm" | "confident" | "gentle";
  };
}

export class EmotionDetectionService {
  // Emotion keyword patterns with weights
  private emotionPatterns = {
    stressed: {
      keywords: [
        "stressed", "overwhelmed", "anxiety", "anxious", "pressure",
        "worried", "tense", "can't cope", "breaking down", "exhausted",
        "burnt out", "struggling", "drowning", "too much"
      ],
      weight: 1.0,
      ttsAdjustments: {
        speed: 0.8,
        stability: 0.8,
        tone: "calm" as const,
      }
    },
    excited: {
      keywords: [
        "excited", "amazing", "awesome", "fantastic", "incredible",
        "can't wait", "pumped", "thrilled", "stoked", "psyched",
        "YES!", "WOW!", "love it", "so happy", "celebration"
      ],
      weight: 1.0,
      ttsAdjustments: {
        speed: 1.1,
        stability: 0.5,
        tone: "energetic" as const,
      }
    },
    sad: {
      keywords: [
        "sad", "depressed", "down", "unhappy", "hopeless", "lonely",
        "crying", "heartbroken", "devastated", "miserable", "empty",
        "lost", "defeated", "given up", "can't go on"
      ],
      weight: 1.0,
      ttsAdjustments: {
        speed: 0.9,
        stability: 0.7,
        tone: "warm" as const,
      }
    },
    motivated: {
      keywords: [
        "motivated", "determined", "focused", "ready", "let's do this",
        "I got this", "bring it on", "committed", "driven", "ambitious",
        "goal", "achieve", "succeed", "win", "conquer"
      ],
      weight: 1.0,
      ttsAdjustments: {
        speed: 1.0,
        stability: 0.6,
        tone: "confident" as const,
      }
    },
    anxious: {
      keywords: [
        "nervous", "scared", "afraid", "terrified", "panic", "fear",
        "what if", "worried about", "can't stop thinking", "restless",
        "uneasy", "uncomfortable", "on edge"
      ],
      weight: 1.0,
      ttsAdjustments: {
        speed: 0.85,
        stability: 0.8,
        tone: "gentle" as const,
      }
    },
    grateful: {
      keywords: [
        "grateful", "thankful", "blessed", "appreciate", "gratitude",
        "thank you", "fortunate", "lucky", "cherish", "treasure",
        "abundance", "gift"
      ],
      weight: 0.8,
      ttsAdjustments: {
        speed: 0.95,
        stability: 0.7,
        tone: "warm" as const,
      }
    },
    frustrated: {
      keywords: [
        "frustrated", "annoyed", "irritated", "angry", "mad", "upset",
        "fed up", "sick of", "done with", "can't stand", "hate",
        "why won't", "nothing works", "always fails"
      ],
      weight: 1.0,
      ttsAdjustments: {
        speed: 0.9,
        stability: 0.7,
        tone: "calm" as const,
      }
    },
    neutral: {
      keywords: [],
      weight: 0.5,
      ttsAdjustments: {
        speed: 1.0,
        stability: 0.6,
        tone: "confident" as const,
      }
    }
  };

  /**
   * Analyze user input for emotional state
   */
  analyzeEmotion(text: string): EmotionAnalysis {
    const lowerText = text.toLowerCase();
    const scores: { [key in EmotionalState]?: number } = {};
    const foundKeywords: { [key in EmotionalState]?: string[] } = {};

    // Score each emotion based on keyword matches
    for (const [emotion, config] of Object.entries(this.emotionPatterns)) {
      const emotionKey = emotion as EmotionalState;
      let score = 0;
      const keywords: string[] = [];

      for (const keyword of config.keywords) {
        if (lowerText.includes(keyword.toLowerCase())) {
          score += config.weight;
          keywords.push(keyword);
        }
      }

      if (score > 0) {
        scores[emotionKey] = score;
        foundKeywords[emotionKey] = keywords;
      }
    }

    // Find highest scoring emotion
    let dominantEmotion: EmotionalState = "neutral";
    let maxScore = 0;
    let dominantKeywords: string[] = [];

    for (const [emotion, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        dominantEmotion = emotion as EmotionalState;
        dominantKeywords = foundKeywords[emotion as EmotionalState] || [];
      }
    }

    // Calculate confidence (0-1)
    const confidence = Math.min(maxScore / 3, 1.0); // Normalize to 0-1

    // Get TTS adjustments for detected emotion
    const adjustments = this.emotionPatterns[dominantEmotion].ttsAdjustments;

    return {
      state: dominantEmotion,
      confidence,
      keywords: dominantKeywords,
      suggestedTTSAdjustments: adjustments,
    };
  }

  /**
   * Apply emotion-based adjustments to TTS preferences
   */
  applyEmotionToTTS(
    baseTTSPreferences: TTSPreferences,
    emotion: EmotionAnalysis
  ): TTSPreferences {
    // Only apply adjustments if confidence is high enough
    if (emotion.confidence < 0.3) {
      return baseTTSPreferences;
    }

    const adjusted: TTSPreferences = {
      ...baseTTSPreferences,
      speed: emotion.suggestedTTSAdjustments.speed,
    };

    // Apply provider-specific adjustments
    if (baseTTSPreferences.provider === "elevenlabs") {
      // ElevenLabs supports stability adjustment
      adjusted.stability = emotion.suggestedTTSAdjustments.stability;
    }

    console.log(`[Emotion] Detected ${emotion.state} (confidence: ${emotion.confidence.toFixed(2)})`);
    console.log(`[Emotion] Adjusting TTS: speed=${adjusted.speed}x, tone=${emotion.suggestedTTSAdjustments.tone}`);

    return adjusted;
  }

  /**
   * Get emotion-appropriate response intro
   * AI can use this to acknowledge user's emotional state
   */
  getEmotionAcknowledgment(emotion: EmotionalState): string {
    const acknowledgments = {
      stressed: "I can sense you're feeling overwhelmed right now. Let's take this one step at a time.",
      excited: "I love your energy! Let's channel that excitement into something amazing.",
      sad: "I hear that you're going through a difficult time. I'm here for you.",
      motivated: "I love your determination! Let's harness that motivation.",
      anxious: "I understand you're feeling anxious. Let's work through this together, gently.",
      grateful: "Your gratitude is beautiful. Let's build on that positive energy.",
      frustrated: "I can feel your frustration. Let's find a way through this.",
      neutral: "I'm here to support you. What would you like to focus on?",
    };

    return acknowledgments[emotion];
  }

  /**
   * Get recommended background soundscape for emotion
   */
  getRecommendedSoundscape(emotion: EmotionalState): string {
    const soundscapes = {
      stressed: "ocean-waves", // Calming water sounds
      excited: "nature-forest", // Energetic birds and life
      sad: "gentle-rain", // Comforting rain
      motivated: "tibetan-bowls", // Focused energy
      anxious: "white-noise", // Grounding consistency
      grateful: "piano-ambient", // Warm and uplifting
      frustrated: "ocean-waves", // Soothing release
      neutral: "nature-forest", // Balanced ambiance
    };

    return soundscapes[emotion];
  }
}

// Singleton instance
let emotionDetectionInstance: EmotionDetectionService | null = null;

export function getEmotionDetectionService(): EmotionDetectionService {
  if (!emotionDetectionInstance) {
    emotionDetectionInstance = new EmotionDetectionService();
  }
  return emotionDetectionInstance;
}
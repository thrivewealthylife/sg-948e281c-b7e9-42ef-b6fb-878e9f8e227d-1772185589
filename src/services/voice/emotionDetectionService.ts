/**
 * Emotion Detection Service
 * Analyzes voice patterns to detect emotional state
 * Adapts AI responses accordingly
 */

import { voiceEventBus } from '../voiceEventBus';

export type EmotionType = 
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'stressed'
  | 'anxious'
  | 'excited'
  | 'calm'
  | 'frustrated';

export interface EmotionAnalysis {
  emotion: EmotionType;
  confidence: number;
  energy: 'low' | 'medium' | 'high';
  valence: 'negative' | 'neutral' | 'positive'; // Overall sentiment
}

export class EmotionDetectionService {
  private currentEmotion: EmotionAnalysis | null = null;
  private emotionHistory: EmotionAnalysis[] = [];
  private readonly HISTORY_SIZE = 5;

  constructor() {
    // Listen for audio capture
    voiceEventBus.on('audio.captured', this.analyzeEmotion.bind(this));
    
    // Listen for transcription (text-based emotion detection)
    voiceEventBus.on('transcription.completed', this.analyzeTextEmotion.bind(this));
  }

  /**
   * Analyze emotion from audio features
   * Uses simple heuristics based on audio characteristics
   */
  private async analyzeEmotion(audioBuffer: ArrayBuffer): Promise<void> {
    try {
      // Create audio context for analysis
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioData = await audioContext.decodeAudioData(audioBuffer.slice(0));

      // Extract basic audio features
      const features = this.extractAudioFeatures(audioData);
      
      // Determine emotion from features
      const emotion = this.classifyEmotion(features);
      
      this.currentEmotion = emotion;
      this.emotionHistory.push(emotion);
      
      // Keep history size limited
      if (this.emotionHistory.length > this.HISTORY_SIZE) {
        this.emotionHistory.shift();
      }

      // Emit emotion detected event
      voiceEventBus.emit('emotion.detected', emotion);

      // Close audio context
      await audioContext.close();
    } catch (error) {
      console.error('[Emotion Detection] Error analyzing audio:', error);
    }
  }

  /**
   * Extract audio features for emotion classification
   */
  private extractAudioFeatures(audioBuffer: AudioBuffer): {
    averageEnergy: number;
    pitchVariance: number;
    speakingRate: number;
    zeroCrossingRate: number;
  } {
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;

    // Calculate average energy (volume/intensity)
    let energySum = 0;
    for (let i = 0; i < channelData.length; i++) {
      energySum += channelData[i] * channelData[i];
    }
    const averageEnergy = Math.sqrt(energySum / channelData.length);

    // Calculate zero crossing rate (pitch variability indicator)
    let zeroCrossings = 0;
    for (let i = 1; i < channelData.length; i++) {
      if ((channelData[i] >= 0 && channelData[i - 1] < 0) || 
          (channelData[i] < 0 && channelData[i - 1] >= 0)) {
        zeroCrossings++;
      }
    }
    const zeroCrossingRate = zeroCrossings / channelData.length;

    // Estimate pitch variance (simplified)
    const windowSize = Math.floor(sampleRate * 0.03); // 30ms windows
    const pitchValues: number[] = [];
    
    for (let i = 0; i < channelData.length - windowSize; i += windowSize) {
      let windowEnergy = 0;
      for (let j = 0; j < windowSize; j++) {
        windowEnergy += channelData[i + j] * channelData[i + j];
      }
      pitchValues.push(Math.sqrt(windowEnergy / windowSize));
    }
    
    const pitchMean = pitchValues.reduce((a, b) => a + b, 0) / pitchValues.length;
    const pitchVariance = pitchValues.reduce((sum, val) => sum + Math.pow(val - pitchMean, 2), 0) / pitchValues.length;

    // Estimate speaking rate (simplified - silence detection)
    const silenceThreshold = averageEnergy * 0.1;
    let nonSilentFrames = 0;
    for (let i = 0; i < channelData.length; i += windowSize) {
      let frameEnergy = 0;
      for (let j = 0; j < windowSize && i + j < channelData.length; j++) {
        frameEnergy += channelData[i + j] * channelData[i + j];
      }
      if (Math.sqrt(frameEnergy / windowSize) > silenceThreshold) {
        nonSilentFrames++;
      }
    }
    const speakingRate = nonSilentFrames / (channelData.length / windowSize);

    return {
      averageEnergy,
      pitchVariance,
      speakingRate,
      zeroCrossingRate,
    };
  }

  /**
   * Classify emotion based on audio features
   * Using simple heuristics (can be replaced with ML model)
   */
  private classifyEmotion(features: {
    averageEnergy: number;
    pitchVariance: number;
    speakingRate: number;
    zeroCrossingRate: number;
  }): EmotionAnalysis {
    const { averageEnergy, pitchVariance, speakingRate, zeroCrossingRate } = features;

    // Determine energy level
    const energy: 'low' | 'medium' | 'high' = 
      averageEnergy < 0.02 ? 'low' : 
      averageEnergy < 0.05 ? 'medium' : 'high';

    // High energy + high variance = excited/stressed
    if (averageEnergy > 0.05 && pitchVariance > 0.01) {
      if (speakingRate > 0.7) {
        return {
          emotion: 'stressed',
          confidence: 0.75,
          energy: 'high',
          valence: 'negative',
        };
      }
      return {
        emotion: 'excited',
        confidence: 0.70,
        energy: 'high',
        valence: 'positive',
      };
    }

    // Low energy + low variance = sad/calm
    if (averageEnergy < 0.03 && pitchVariance < 0.005) {
      if (speakingRate < 0.4) {
        return {
          emotion: 'sad',
          confidence: 0.65,
          energy: 'low',
          valence: 'negative',
        };
      }
      return {
        emotion: 'calm',
        confidence: 0.70,
        energy: 'low',
        valence: 'positive',
      };
    }

    // Medium energy + high pitch variance = anxious
    if (averageEnergy > 0.03 && averageEnergy < 0.06 && pitchVariance > 0.008) {
      return {
        emotion: 'anxious',
        confidence: 0.65,
        energy: 'medium',
        valence: 'negative',
      };
    }

    // High speaking rate + medium energy = frustrated
    if (speakingRate > 0.75 && averageEnergy > 0.04) {
      return {
        emotion: 'frustrated',
        confidence: 0.60,
        energy: 'high',
        valence: 'negative',
      };
    }

    // Default to neutral
    return {
      emotion: 'neutral',
      confidence: 0.50,
      energy: 'medium',
      valence: 'neutral',
    };
  }

  /**
   * Analyze emotion from text content (sentiment analysis)
   * Complements audio-based emotion detection
   */
  private async analyzeTextEmotion({ text }: { text: string }): Promise<void> {
    // Simple keyword-based sentiment analysis
    const negativeWords = ['sad', 'depressed', 'anxious', 'worried', 'stressed', 'overwhelmed', 'frustrated', 'angry', 'hate', 'terrible', 'awful', 'hopeless'];
    const positiveWords = ['happy', 'excited', 'great', 'amazing', 'wonderful', 'love', 'fantastic', 'excellent', 'perfect', 'grateful', 'thankful'];
    const stressWords = ['urgent', 'pressure', 'deadline', 'overwhelmed', 'too much', 'can\'t handle'];

    const lowerText = text.toLowerCase();
    
    const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;
    const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
    const stressCount = stressWords.filter(word => lowerText.includes(word)).length;

    // If we already have audio-based emotion, enhance it with text analysis
    if (this.currentEmotion) {
      // Adjust confidence based on text alignment
      if (negativeCount > 0 && this.currentEmotion.valence === 'negative') {
        this.currentEmotion.confidence = Math.min(0.95, this.currentEmotion.confidence + 0.15);
      } else if (positiveCount > 0 && this.currentEmotion.valence === 'positive') {
        this.currentEmotion.confidence = Math.min(0.95, this.currentEmotion.confidence + 0.15);
      }
      
      // Detect stress from text even if audio didn't catch it
      if (stressCount >= 2 && this.currentEmotion.emotion !== 'stressed') {
        this.currentEmotion.emotion = 'stressed';
        this.currentEmotion.valence = 'negative';
        this.currentEmotion.confidence = 0.80;
      }
    }
  }

  /**
   * Get current emotion state
   */
  getCurrentEmotion(): EmotionAnalysis | null {
    return this.currentEmotion;
  }

  /**
   * Get emotion trend over recent interactions
   */
  getEmotionTrend(): {
    dominant: EmotionType;
    trajectory: 'improving' | 'declining' | 'stable';
    avgEnergy: 'low' | 'medium' | 'high';
  } {
    if (this.emotionHistory.length === 0) {
      return {
        dominant: 'neutral',
        trajectory: 'stable',
        avgEnergy: 'medium',
      };
    }

    // Find most common emotion
    const emotionCounts = new Map<EmotionType, number>();
    let energySum = 0;
    
    for (const analysis of this.emotionHistory) {
      emotionCounts.set(analysis.emotion, (emotionCounts.get(analysis.emotion) || 0) + 1);
      energySum += analysis.energy === 'low' ? 1 : analysis.energy === 'medium' ? 2 : 3;
    }

    const dominant = Array.from(emotionCounts.entries())
      .reduce((a, b) => a[1] > b[1] ? a : b)[0];

    // Determine trajectory by comparing recent vs older emotions
    const recentValence = this.emotionHistory.slice(-2);
    const olderValence = this.emotionHistory.slice(0, 2);
    
    const recentPositive = recentValence.filter(e => e.valence === 'positive').length;
    const olderPositive = olderValence.filter(e => e.valence === 'positive').length;
    
    let trajectory: 'improving' | 'declining' | 'stable' = 'stable';
    if (recentPositive > olderPositive) trajectory = 'improving';
    else if (recentPositive < olderPositive) trajectory = 'declining';

    const avgEnergy = energySum / this.emotionHistory.length;
    const avgEnergyLevel: 'low' | 'medium' | 'high' = 
      avgEnergy < 1.5 ? 'low' : avgEnergy < 2.5 ? 'medium' : 'high';

    return {
      dominant,
      trajectory,
      avgEnergy: avgEnergyLevel,
    };
  }

  /**
   * Generate emotion-aware system prompt enhancement
   */
  getEmotionAwarePrompt(): string {
    const emotion = this.currentEmotion;
    
    if (!emotion) {
      return '';
    }

    const prompts: Record<EmotionType, string> = {
      stressed: "The user appears stressed or overwhelmed. Respond with calming, reassuring language. Keep answers concise and actionable. Focus on breaking down complex problems into manageable steps. Use a slower, more measured speaking pace.",
      
      anxious: "The user seems anxious or worried. Be particularly empathetic and validating. Acknowledge their feelings without dismissing them. Provide grounding techniques and practical coping strategies. Use a warm, steady tone.",
      
      sad: "The user appears to be feeling down. Show deep empathy and compassion. Avoid toxic positivity - validate their feelings first. Gently guide toward constructive perspectives when appropriate. Use a softer, slower voice.",
      
      frustrated: "The user seems frustrated. Acknowledge the difficulty of their situation. Help them identify specific obstacles and actionable solutions. Be direct and solution-focused without minimizing their frustration.",
      
      excited: "The user is excited and energetic! Match their enthusiasm while staying grounded. Help channel their energy productively. Celebrate wins while gently bringing focus to next steps.",
      
      happy: "The user is in a positive mood. Maintain their positive state while building on it constructively. This is a great time for challenging growth conversations or setting ambitious goals.",
      
      calm: "The user appears calm and centered. This is an ideal state for deeper reflection and strategic planning. Engage in more thoughtful, nuanced conversations.",
      
      neutral: "",
    };

    return prompts[emotion.emotion] || '';
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    voiceEventBus.off('audio.captured', this.analyzeEmotion.bind(this));
    voiceEventBus.off('transcription.completed', this.analyzeTextEmotion.bind(this));
    this.emotionHistory = [];
    this.currentEmotion = null;
  }
}

export const emotionDetectionService = new EmotionDetectionService();
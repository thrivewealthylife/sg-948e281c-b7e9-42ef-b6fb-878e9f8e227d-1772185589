/**
 * Voice Event Bus - Central nervous system for voice chat
 * All services communicate through this event bus (loose coupling)
 */

import { EventEmitter } from 'events';

export type VoiceEvent =
  // Audio Capture Events
  | { type: 'audio.capture.started' }
  | { type: 'audio.capture.stopped' }
  | { type: 'audio.captured'; data: { buffer: ArrayBuffer; mimeType: string } }
  | { type: 'audio.capture.error'; error: Error }
  
  // Audio Level Events
  | { type: 'audio.input.level'; data: { level: number } }
  | { type: 'audio.output.level'; data: { level: number } }
  
  // Transcription Events
  | { type: 'transcription.started' }
  | { type: 'transcription.completed'; data: { text: string; language?: string } }
  | { type: 'transcription.error'; error: Error }
  
  // AI Response Events
  | { type: 'ai.thinking' }
  | { type: 'ai.chunk'; data: { text: string; isComplete: boolean } }
  | { type: 'ai.completed'; data: { fullText: string } }
  | { type: 'ai.error'; error: Error }
  | { type: 'ai.interrupted' }
  | { type: 'ai.metadata'; data: { metadata: any } }
  | { type: 'ai.response'; data: { text: string } }
  
  // TTS Events
  | { type: 'tts.started' }
  | { type: 'tts.chunk'; data: ArrayBuffer }
  | { type: 'tts.completed' }
  | { type: 'tts.error'; error: Error }
  | { type: 'tts.cancelled' }
  
  // Playback Events
  | { type: 'playback.started' }
  | { type: 'playback.chunk.started'; data: { chunkIndex: number } }
  | { type: 'playback.chunk.ended'; data: { chunkIndex: number } }
  | { type: 'playback.ended' }
  | { type: 'playback.paused' }
  | { type: 'playback.resumed' }
  | { type: 'playback.stopped' }
  | { type: 'playback.error'; error: Error }
  
  // System Events
  | { type: 'system.ready' }
  | { type: 'system.offline' }
  | { type: 'system.online' }
  | { type: 'conversation.started'; data: { welcomeMessage: string; threadId: string | null } }
  | { type: 'conversation.ended' }
  
  // State Events
  | { type: 'state.changed'; data: { from: string; to: string } }
  | { type: 'emotion.detected'; data: { emotion: string; confidence: number } }
  | { type: 'language.detected'; data: { language: string; confidence: number } }
  | { type: 'language.changed'; data: { language: string } }
  | { type: 'gender.changed'; data: { gender: string } }
  | { type: 'permission.denied'; data: { type: string; message: string } }
  | { type: 'conversation.error'; data: { error: Error; stage: string } }
  | { type: 'conversation.stopped' }
  | { type: 'history.cleared' }
  
  // Welcome Phase Events
  | { type: 'welcome.started' }
  | { type: 'welcome.ended' }
  
  // Voice Selection Events
  | { type: 'voice.changed'; data: { persona: any } }
  | { type: 'voice.auto-switched'; data: { reason: string; newVoice: string } }
  
  // Pillar Context Events
  | { type: 'pillar.suggested'; data: { current: string; suggested: string; confidence: number } }
  | { type: 'pillar.switched'; data: { pillar: any } };

export type VoiceEventType = VoiceEvent['type'];

class VoiceEventBus extends EventEmitter {
  private eventLog: Array<{ timestamp: number; event: string; data?: any }> = [];
  private debugMode: boolean = process.env.NODE_ENV === 'development';

  constructor() {
    super();
    this.setMaxListeners(50); // Allow many listeners
  }

  /**
   * Emit an event with automatic logging
   */
  emit(event: VoiceEventType, data?: any): boolean {
    // Log event for debugging
    if (this.debugMode) {
      this.eventLog.push({
        timestamp: Date.now(),
        event,
        data: data ? (data instanceof Error ? data.message : data) : undefined,
      });
      console.log(`[VoiceEventBus] ${event}`, data ? '✓' : '');
    }

    return super.emit(event, data);
  }

  /**
   * Subscribe to events with type safety
   */
  on(event: VoiceEventType | '*', listener: (...args: any[]) => void): this {
    return super.on(event, listener);
  }

  /**
   * Subscribe once to an event
   */
  once(event: VoiceEventType, listener: (...args: any[]) => void): this {
    return super.once(event, listener);
  }

  /**
   * Unsubscribe from events
   */
  off(event: VoiceEventType, listener: (...args: any[]) => void): this {
    return super.off(event, listener);
  }

  /**
   * Get event log for debugging
   */
  getEventLog(): Array<{ timestamp: number; event: string; data?: any }> {
    return [...this.eventLog];
  }

  /**
   * Clear event log
   */
  clearEventLog(): void {
    this.eventLog = [];
  }

  /**
   * Get timeline of events with durations
   */
  getTimeline(): Array<{ event: string; timestamp: number; duration?: number }> {
    const timeline: Array<{ event: string; timestamp: number; duration?: number }> = [];
    const startEvents = new Map<string, number>();

    for (const log of this.eventLog) {
      if (log.event.includes('.started')) {
        const baseEvent = log.event.replace('.started', '');
        startEvents.set(baseEvent, log.timestamp);
      } else if (log.event.includes('.completed') || log.event.includes('.ended')) {
        const baseEvent = log.event.replace('.completed', '').replace('.ended', '');
        const startTime = startEvents.get(baseEvent);
        if (startTime) {
          timeline.push({
            event: baseEvent,
            timestamp: startTime,
            duration: log.timestamp - startTime,
          });
          startEvents.delete(baseEvent);
        }
      }
    }

    return timeline;
  }

  /**
   * Get performance metrics
   */
  getMetrics(): {
    averageTranscriptionTime?: number;
    averageAITime?: number;
    averageTTSTime?: number;
    totalEvents: number;
    errorCount: number;
  } {
    const timeline = this.getTimeline();
    const errors = this.eventLog.filter((log) => log.event.includes('.error'));

    const transcriptionTimes = timeline
      .filter((t) => t.event === 'transcription')
      .map((t) => t.duration!);
    const aiTimes = timeline.filter((t) => t.event === 'ai').map((t) => t.duration!);
    const ttsTimes = timeline.filter((t) => t.event === 'tts').map((t) => t.duration!);

    return {
      averageTranscriptionTime:
        transcriptionTimes.length > 0
          ? transcriptionTimes.reduce((a, b) => a + b, 0) / transcriptionTimes.length
          : undefined,
      averageAITime:
        aiTimes.length > 0 ? aiTimes.reduce((a, b) => a + b, 0) / aiTimes.length : undefined,
      averageTTSTime:
        ttsTimes.length > 0 ? ttsTimes.reduce((a, b) => a + b, 0) / ttsTimes.length : undefined,
      totalEvents: this.eventLog.length,
      errorCount: errors.length,
    };
  }

  /**
   * Enable/disable debug mode
   */
  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
  }
}

// Singleton instance
export const voiceEventBus = new VoiceEventBus();
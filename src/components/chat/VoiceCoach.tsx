import { useState, useEffect, useRef } from 'react';
import { VoiceCoachOrchestrator } from '@/services/voice/voiceCoachOrchestrator';
import { voiceEventBus } from '@/services/voiceEventBus';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Mic, MicOff, Volume2, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export function VoiceCoach() {
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<string>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  
  const orchestratorRef = useRef<VoiceCoachOrchestrator | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Orchestrator on mount
  useEffect(() => {
    orchestratorRef.current = new VoiceCoachOrchestrator();
    
    // Set initial context
    orchestratorRef.current.setContext(
      "You are a supportive and wise life coach. Be concise, empathetic, and action-oriented. " +
      "Focus on helping the user achieve their goals and overcome mental blocks. " +
      "Keep responses relatively short (2-3 sentences) to maintain a conversational flow."
    );

    return () => {
      orchestratorRef.current?.cleanup();
    };
  }, []);

  // Subscribe to events
  useEffect(() => {
    const handleTranscriptionStarted = () => {
        setStatus('transcribing');
        setError(null);
    };

    const handleTranscriptionCompleted = ({ text }: { text: string }) => {
      setTranscript(text);
      setMessages(prev => [...prev, { role: 'user', content: text }]);
      setStatus('thinking');
    };

    const handleTranscriptionError = (err: Error) => {
        setStatus('error');
        setError(`Transcription failed: ${err.message}`);
        setIsRecording(false);
    };

    const handleAiThinking = () => {
        setStatus('thinking');
        setAiResponse('');
    };

    const handleAiChunk = ({ text }: { text: string }) => {
      setAiResponse(prev => prev + text);
    };

    const handleAiCompleted = ({ fullText }: { fullText: string }) => {
      setMessages(prev => [...prev, { role: 'assistant', content: fullText }]);
      setAiResponse(''); // Clear streaming buffer as it's now in messages
    };

    const handleAiError = (err: Error) => {
        setStatus('error');
        setError(`AI Error: ${err.message}`);
    };

    const handleTtsStarted = () => setStatus('synthesizing');
    
    const handlePlaybackStarted = () => setStatus('speaking');
    
    const handlePlaybackEnded = () => setStatus('idle');

    // Attach listeners
    voiceEventBus.on('transcription.started', handleTranscriptionStarted);
    voiceEventBus.on('transcription.completed', handleTranscriptionCompleted);
    voiceEventBus.on('transcription.error', handleTranscriptionError);
    voiceEventBus.on('ai.thinking', handleAiThinking);
    voiceEventBus.on('ai.chunk', handleAiChunk);
    voiceEventBus.on('ai.completed', handleAiCompleted);
    voiceEventBus.on('ai.error', handleAiError);
    voiceEventBus.on('tts.started', handleTtsStarted);
    voiceEventBus.on('playback.started', handlePlaybackStarted);
    voiceEventBus.on('playback.ended', handlePlaybackEnded);

    return () => {
      voiceEventBus.off('transcription.started', handleTranscriptionStarted);
      voiceEventBus.off('transcription.completed', handleTranscriptionCompleted);
      voiceEventBus.off('transcription.error', handleTranscriptionError);
      voiceEventBus.off('ai.thinking', handleAiThinking);
      voiceEventBus.off('ai.chunk', handleAiChunk);
      voiceEventBus.off('ai.completed', handleAiCompleted);
      voiceEventBus.off('ai.error', handleAiError);
      voiceEventBus.off('tts.started', handleTtsStarted);
      voiceEventBus.off('playback.started', handlePlaybackStarted);
      voiceEventBus.off('playback.ended', handlePlaybackEnded);
    };
  }, []);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiResponse]);

  const toggleRecording = async () => {
    if (!orchestratorRef.current) return;

    if (isRecording) {
      orchestratorRef.current.stopConversation();
      setIsRecording(false);
    } else {
      try {
        setError(null);
        await orchestratorRef.current.startConversation();
        setIsRecording(true);
        setStatus('listening');
      } catch (err) {
        console.error('Failed to start recording:', err);
        setError('Could not access microphone');
        setStatus('error');
      }
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'listening': return 'bg-red-500 animate-pulse';
      case 'transcribing': return 'bg-yellow-500';
      case 'thinking': return 'bg-purple-500 animate-pulse';
      case 'speaking': return 'bg-green-500 animate-pulse';
      case 'error': return 'bg-destructive';
      default: return 'bg-slate-500';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'listening': return 'Listening...';
      case 'transcribing': return 'Transcribing...';
      case 'thinking': return 'Thinking...';
      case 'synthesizing': return 'Preparing Voice...';
      case 'speaking': return 'Speaking...';
      case 'error': return 'Error';
      default: return 'Ready';
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle className="flex items-center gap-2">
                <Volume2 className="h-6 w-6 text-primary" />
                AI Voice Coach
                </CardTitle>
                <CardDescription>Have a natural conversation with your AI coach</CardDescription>
            </div>
            <Badge variant="outline" className={cn("text-white transition-all duration-300", getStatusColor())}>
                {getStatusText()}
            </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Messages Area */}
        <ScrollArea className="h-[400px] w-full rounded-md border p-4 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex flex-col gap-4">
            {messages.length === 0 && !aiResponse && (
              <div className="text-center text-muted-foreground py-10">
                <p>Tap the microphone to start talking.</p>
              </div>
            )}
            
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex w-max max-w-[80%] flex-col gap-2 rounded-lg px-3 py-2 text-sm",
                  msg.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                {msg.content}
              </motion.div>
            ))}
            
            {/* Streaming Response */}
            {aiResponse && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex w-max max-w-[80%] flex-col gap-2 rounded-lg px-3 py-2 text-sm bg-muted"
              >
                <span className="flex gap-1">
                    {aiResponse}
                    <span className="w-1.5 h-4 bg-primary/50 animate-pulse inline-block ml-1"/>
                </span>
              </motion.div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Error Display */}
        <AnimatePresence>
            {error && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 text-destructive bg-destructive/10 p-3 rounded-md text-sm"
                >
                    <AlertCircle className="h-4 w-4" />
                    {error}
                </motion.div>
            )}
        </AnimatePresence>

        {/* Controls */}
        <div className="flex justify-center pt-2">
          <Button
            size="lg"
            variant={isRecording ? "destructive" : "default"}
            className={cn(
                "rounded-full h-16 w-16 shadow-xl transition-all duration-300 transform hover:scale-105", 
                isRecording && "ring-4 ring-destructive/30"
            )}
            onClick={toggleRecording}
          >
            {isRecording ? (
                <MicOff className="h-8 w-8" />
            ) : status === 'thinking' || status === 'speaking' ? (
                <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
                <Mic className="h-8 w-8" />
            )}
          </Button>
        </div>
        
        <div className="text-center text-xs text-muted-foreground">
            {isRecording ? "Tap to stop recording" : "Tap to speak"}
        </div>
      </CardContent>
    </Card>
  );
}
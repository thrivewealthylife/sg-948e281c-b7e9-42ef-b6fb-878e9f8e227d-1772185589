import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  BookOpen, 
  GitBranch, 
  Layers, 
  Mic, 
  Brain, 
  Zap,
  CheckCircle,
  Clock,
  TrendingUp,
  Search,
  FileText,
  Code,
  Workflow,
  Radio,
  Volume2,
  MessageSquare,
  Sparkles,
  Download,
  ExternalLink
} from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";

/**
 * SYSTEM DOCUMENTATION HUB
 * 
 * Comprehensive documentation for all TWL features and architecture
 * - Feature documentation with implementation details
 * - System architecture visualization
 * - Changelog and version history
 * - Performance optimization guide
 */

interface FeatureDoc {
  id: string;
  title: string;
  category: "voice" | "ai" | "content" | "pipeline" | "integration";
  status: "stable" | "beta" | "experimental";
  version: string;
  lastUpdated: string;
  description: string;
  technicalDetails: string;
  relatedComponents: string[];
  icon: any;
}

const featureDocs: FeatureDoc[] = [
  {
    id: "voice-coach-orchestrator",
    title: "Voice Coach Orchestrator",
    category: "voice",
    status: "stable",
    version: "2.0.0",
    lastUpdated: "2025-12-09",
    description: "Central coordination hub for real-time voice interactions. Manages audio capture, transcription, AI responses, and TTS streaming in a seamless conversational flow.",
    technicalDetails: `
**Architecture:**
- Event-driven design using VoiceEventBus
- Asynchronous audio pipeline with state management
- Integration with OpenAI Whisper (transcription) and TTS services
- Real-time emotion detection and language analysis

**Key Features:**
- Duplex audio streaming (capture + playback)
- Context-aware AI responses via Unified AI Brain
- Dynamic voice selection based on user preferences
- Emotion-adaptive conversation flow
- Advanced prompting with RAG context

**Performance:**
- Average latency: 800-1200ms end-to-end
- Streaming TTS reduces perceived wait time
- Background processing for non-blocking UX

**Files:**
- src/services/voice/voiceCoachOrchestrator.ts
- src/services/voice/audioCaptureService.ts
- src/services/voice/transcriptionService.ts
- src/services/voice/ttsStreamingService.ts
- src/services/voice/audioPlaybackService.ts
    `,
    relatedComponents: ["VoiceEventBus", "UnifiedAIBrain", "EmotionDetection", "VoiceSelection"],
    icon: Mic
  },
  {
    id: "voice-event-bus",
    title: "Voice Event Bus",
    category: "voice",
    status: "stable",
    version: "1.5.0",
    lastUpdated: "2025-12-09",
    description: "Reactive event system for coordinating voice interaction lifecycle. Enables loose coupling between audio capture, AI processing, and playback systems.",
    technicalDetails: `
**Architecture:**
- Publisher-subscriber pattern (EventEmitter-based)
- Type-safe event definitions with TypeScript
- Automatic event logging and debugging
- Error boundary isolation per listener

**Key Events:**
- audio:capture_start / audio:capture_stop
- transcription:start / transcription:complete
- ai:response_start / ai:response_complete
- tts:stream_start / tts:chunk / tts:complete
- playback:start / playback:end
- error events for each stage

**Use Cases:**
- Coordinating multi-stage voice pipeline
- UI state synchronization (visualizers, status indicators)
- Analytics and performance monitoring
- Debugging voice interaction flow

**Files:**
- src/services/voiceEventBus.ts
    `,
    relatedComponents: ["VoiceCoachOrchestrator", "VoiceVisualizer", "AnalyticsHub"],
    icon: Radio
  },
  {
    id: "unified-ai-brain",
    title: "Unified AI Brain",
    category: "ai",
    status: "stable",
    version: "3.0.0",
    lastUpdated: "2025-12-09",
    description: "Central intelligence routing system. Analyzes user intent and delegates to specialized agents (Pillar Agents, Master Agent, Vector Intelligence) for context-aware responses.",
    technicalDetails: `
**Architecture:**
- Intent classification using GPT-4o-mini
- Router pattern with specialized agents
- Memory layer for conversation context
- RAG (Retrieval-Augmented Generation) integration

**Intelligence Stack:**
1. Intent Analysis → Classify user request
2. Agent Selection → Route to best specialist
3. Context Retrieval → Fetch relevant content via Vector Intelligence
4. Response Generation → Grounded, personalized answers
5. Memory Update → Store conversation for continuity

**Specialized Agents:**
- Pillar Agents (6): Domain experts for each pillar
- Master Agent: General coaching and motivation
- Vector Intelligence: Content discovery and semantic search
- Emotion Detection: Sentiment analysis and empathy

**Performance:**
- Intent classification: ~300ms
- Full response (with RAG): ~2-4s
- Streaming responses reduce perceived latency

**Files:**
- src/services/unifiedAIBrain.ts
- src/services/pillarAgentService.ts
- src/services/masterAgentService.ts
- src/services/vectorIntelligence.ts
    `,
    relatedComponents: ["PillarAgents", "VectorIntelligence", "MemoryLayer", "AnalyticsHub"],
    icon: Brain
  },
  {
    id: "vector-intelligence",
    title: "Vector Intelligence",
    category: "ai",
    status: "stable",
    version: "2.5.0",
    lastUpdated: "2025-12-05",
    description: "Semantic search engine for content discovery. Uses embeddings to find relevant courses, meditations, and practices based on user queries and context.",
    technicalDetails: `
**Architecture:**
- OpenAI text-embedding-3-small for vector generation
- Supabase pgvector for similarity search
- Automatic content indexing on creation/update
- Multi-dimensional relevance scoring

**Indexed Content:**
- Course lessons and modules
- Meditations and affirmations
- Visualizations and practices
- User-generated content (journaling, goals)

**Search Capabilities:**
- Semantic similarity (not just keyword matching)
- Cross-pillar content discovery
- Personalized recommendations based on history
- Similar content suggestions

**Performance:**
- Embedding generation: ~100-200ms
- Vector search: <100ms
- Index updates: Real-time on content changes

**Files:**
- src/services/vectorIntelligence.ts
- Supabase Edge Functions for indexing
    `,
    relatedComponents: ["UnifiedAIBrain", "ContentLibrary", "Recommendations"],
    icon: Sparkles
  },
  {
    id: "emotion-detection",
    title: "Emotion Detection Service",
    category: "ai",
    status: "beta",
    version: "1.2.0",
    lastUpdated: "2025-12-09",
    description: "AI-powered emotion analysis from text and voice. Adapts coaching responses based on detected emotional state for empathetic conversations.",
    technicalDetails: `
**Architecture:**
- GPT-4o-mini for emotion classification
- Multi-dimensional emotion scoring (valence, arousal, dominance)
- Trend detection across conversation history
- Real-time adaptation of AI responses

**Emotion Categories:**
- Primary: Happy, Sad, Angry, Anxious, Peaceful, Energized
- Intensity: Low, Medium, High
- Trends: Improving, Declining, Stable

**Integration Points:**
- Voice Coach: Adapts tone and pacing
- AI Brain: Contextualizes responses based on mood
- Content Recommendations: Suggests mood-appropriate exercises
- Analytics: Tracks emotional journey over time

**Performance:**
- Detection latency: ~500ms
- Confidence threshold: 70% for action triggers

**Files:**
- src/services/voice/emotionDetectionService.ts
- src/services/emotionDetectionService.ts
    `,
    relatedComponents: ["VoiceCoach", "UnifiedAIBrain", "AnalyticsHub"],
    icon: MessageSquare
  },
  {
    id: "advanced-prompting",
    title: "Advanced Prompting Service",
    category: "ai",
    status: "beta",
    version: "1.0.0",
    lastUpdated: "2025-12-09",
    description: "Dynamic system prompt generation with RAG context injection. Creates specialized prompts for voice coaching based on user context, pillar focus, and conversation history.",
    technicalDetails: `
**Architecture:**
- Template-based prompt engineering
- Context injection from multiple sources
- RAG integration for grounded responses
- Multi-language prompt optimization

**Prompt Components:**
1. Base System Instructions (role, behavior, constraints)
2. User Context (profile, preferences, history)
3. Pillar-Specific Knowledge (when focused on a pillar)
4. RAG Content (retrieved relevant information)
5. Conversation Memory (recent exchanges)
6. Emotion Context (current emotional state)

**Optimization Strategies:**
- Token budget management (stay under model limits)
- Relevance scoring for RAG content
- Dynamic prompt compression
- Multi-language template selection

**Performance:**
- Prompt generation: ~200-400ms
- RAG retrieval: ~500-800ms
- Total overhead: ~1s before AI response

**Files:**
- src/services/voice/advancedPromptingService.ts
- src/services/aiGroundingService.ts
    `,
    relatedComponents: ["VoiceCoach", "UnifiedAIBrain", "VectorIntelligence"],
    icon: Code
  },
  {
    id: "tts-streaming",
    title: "TTS Streaming Service",
    category: "voice",
    status: "stable",
    version: "2.0.0",
    lastUpdated: "2025-11-20",
    description: "High-performance text-to-speech with streaming audio. Supports OpenAI TTS, ElevenLabs, and hybrid strategies for optimal quality and latency.",
    technicalDetails: `
**Architecture:**
- Chunk-based streaming (play audio as it arrives)
- Dynamic provider selection (OpenAI, ElevenLabs, fallback)
- Audio queue management for smooth playback
- Caching for repeated phrases

**Provider Strategies:**
- OpenAI TTS: Fast, cost-effective, good quality
- ElevenLabs: Premium voices, higher latency
- Hybrid: Auto-select based on content length and context

**Streaming Pipeline:**
1. Text → TTS API request
2. Audio chunks arrive progressively
3. Chunks queued for playback
4. Continuous playback while streaming
5. Seamless transitions between chunks

**Performance:**
- Time to first audio: ~800ms
- Streaming reduces perceived latency by 40-60%
- Chunk size optimization for network efficiency

**Files:**
- src/services/voice/ttsStreamingService.ts
- src/services/hybridTtsService.ts
- src/services/streamingTtsService.ts
    `,
    relatedComponents: ["AudioPlayback", "VoiceSelection", "VoiceCoach"],
    icon: Volume2
  },
  {
    id: "daily-exercise-pipeline",
    title: "Daily Exercise Pipeline",
    category: "pipeline",
    status: "stable",
    version: "2.5.0",
    lastUpdated: "2025-11-30",
    description: "Configurable workflow engine for guided transformation journeys. Orchestrates multi-step exercises (meditation, journaling, visualization) with state persistence.",
    technicalDetails: `
**Architecture:**
- JSON-based pipeline definitions
- State machine for step progression
- Session persistence in Supabase
- Dynamic content injection

**Pipeline Structure:**
{
  "id": "daily_alignment",
  "name": "Daily Alignment",
  "type": "daily_routine",
  "steps": [
    { "type": "meditation", "duration": 300 },
    { "type": "journaling", "prompt": "..." },
    { "type": "affirmation", "count": 3 }
  ]
}

**Features:**
- Resumable sessions (pick up where you left off)
- Progress tracking and analytics
- Conditional branching based on user choices
- Mood-based content adaptation

**Use Cases:**
- Morning routines
- Evening wind-down
- Transformation journeys (6-week programs)
- Quick resets (5-10 minutes)

**Files:**
- src/services/dailyExercisePipeline.ts
- src/services/pipelineFlowService.ts
- src/services/pipelineRunner.ts
    `,
    relatedComponents: ["SessionManager", "ContentLibrary", "AnalyticsHub"],
    icon: Workflow
  }
];

const changelog = [
  {
    version: "2.5.0",
    date: "2025-12-09",
    type: "major" as const,
    changes: [
      "✨ Voice Coach Orchestrator 2.0 - Complete rewrite for better performance",
      "⚡ Reduced voice interaction latency by 40%",
      "🎯 Advanced Prompting Service with RAG integration",
      "🎭 Emotion Detection Service for adaptive conversations",
      "🔧 Voice Event Bus for better coordination"
    ]
  },
  {
    version: "2.4.0",
    date: "2025-12-05",
    type: "major" as const,
    changes: [
      "🚀 App load time reduced from 5-8s to 2-3s",
      "🔄 Non-blocking auth initialization",
      "💾 30-second memory cache for auth state",
      "🎨 Lazy loading for below-the-fold content",
      "🛡️ Eliminated white screen issues with timeout protection"
    ]
  },
  {
    version: "2.3.0",
    date: "2025-11-30",
    type: "minor" as const,
    changes: [
      "📊 Analytics Hub with real-time metrics",
      "🎯 Vector Intelligence improvements",
      "🔐 Enhanced admin security with whitelist",
      "🌍 Multi-language support optimization"
    ]
  },
  {
    version: "2.2.0",
    date: "2025-11-25",
    type: "minor" as const,
    changes: [
      "🎵 Background sounds service",
      "🎙️ Voice configuration management",
      "📱 PWA improvements",
      "🔄 Session recovery enhancements"
    ]
  }
];

const architectureComponents = [
  {
    name: "Voice Coach System",
    components: [
      "VoiceCoachOrchestrator",
      "AudioCaptureService",
      "TranscriptionService",
      "AIResponseService",
      "TTSStreamingService",
      "AudioPlaybackService",
      "VoiceEventBus"
    ]
  },
  {
    name: "AI Intelligence Layer",
    components: [
      "UnifiedAIBrain",
      "PillarAgentService",
      "MasterAgentService",
      "VectorIntelligence",
      "EmotionDetection",
      "AdvancedPrompting"
    ]
  },
  {
    name: "Content & Pipeline",
    components: [
      "DailyExercisePipeline",
      "ContentLibraryService",
      "PipelineFlowService",
      "JourneySessionService"
    ]
  },
  {
    name: "Infrastructure",
    components: [
      "UniversalAuth",
      "AnalyticsHub",
      "TokenLimitService",
      "ProfileService",
      "RealtimeService"
    ]
  }
];

export default function SystemDocs() {
  const [activeTab, setActiveTab] = useState("features");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredDocs = featureDocs.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         doc.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "voice": return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300";
      case "ai": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
      case "content": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
      case "pipeline": return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300";
      case "integration": return "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300";
      default: return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "stable": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
      case "beta": return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300";
      case "experimental": return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300";
      default: return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300";
    }
  };

  return (
    <ProtectedRoute requireAdmin>
      <AppLayout>
        <div className="container mx-auto p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <BookOpen className="h-8 w-8 text-primary" />
                System Documentation
              </h1>
              <p className="text-muted-foreground mt-1">
                Features, architecture, and changelog for TWL platform
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export Docs
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href="https://github.com/your-repo/twl" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  GitHub
                </a>
              </Button>
            </div>
          </div>

          {/* Main Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="features">Features</TabsTrigger>
              <TabsTrigger value="architecture">Architecture</TabsTrigger>
              <TabsTrigger value="changelog">Changelog</TabsTrigger>
              <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
            </TabsList>

            {/* Features Tab */}
            <TabsContent value="features" className="space-y-6">
              {/* Search & Filters */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search features..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        variant={selectedCategory === null ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedCategory(null)}
                      >
                        All
                      </Button>
                      <Button
                        variant={selectedCategory === "voice" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedCategory("voice")}
                      >
                        Voice
                      </Button>
                      <Button
                        variant={selectedCategory === "ai" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedCategory("ai")}
                      >
                        AI
                      </Button>
                      <Button
                        variant={selectedCategory === "pipeline" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedCategory("pipeline")}
                      >
                        Pipeline
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Feature Cards */}
              <div className="grid gap-6">
                {filteredDocs.map((doc) => {
                  const Icon = doc.icon;
                  return (
                    <Card key={doc.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-3 bg-primary/10 rounded-lg">
                              <Icon className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                              <CardTitle className="text-xl">{doc.title}</CardTitle>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge className={getCategoryColor(doc.category)}>
                                  {doc.category}
                                </Badge>
                                <Badge className={getStatusColor(doc.status)}>
                                  {doc.status}
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                  v{doc.version} • {doc.lastUpdated}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-muted-foreground">{doc.description}</p>
                        
                        <div className="bg-muted/50 rounded-lg p-4">
                          <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Technical Details
                          </h4>
                          <pre className="text-sm whitespace-pre-wrap font-mono text-muted-foreground">
                            {doc.technicalDetails.trim()}
                          </pre>
                        </div>

                        <div>
                          <h4 className="font-semibold mb-2">Related Components</h4>
                          <div className="flex flex-wrap gap-2">
                            {doc.relatedComponents.map((comp) => (
                              <Badge key={comp} variant="outline">
                                {comp}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* Architecture Tab */}
            <TabsContent value="architecture" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5" />
                    System Architecture
                  </CardTitle>
                  <CardDescription>
                    Overview of TWL platform components and their interactions
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {architectureComponents.map((layer) => (
                    <div key={layer.name} className="space-y-3">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Zap className="h-5 w-5 text-primary" />
                        {layer.name}
                      </h3>
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {layer.components.map((comp) => (
                          <div
                            key={comp}
                            className="p-3 border rounded-lg bg-card hover:shadow-md transition-shadow"
                          >
                            <p className="font-mono text-sm">{comp}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <Alert>
                    <Layers className="h-4 w-4" />
                    <AlertDescription>
                      <p className="font-medium mb-2">Data Flow</p>
                      <ol className="list-decimal list-inside space-y-1 text-sm">
                        <li>User interaction → Voice Coach / UI</li>
                        <li>Intent analysis → Unified AI Brain</li>
                        <li>Context retrieval → Vector Intelligence</li>
                        <li>Specialized processing → Pillar Agents</li>
                        <li>Response generation → Streaming TTS</li>
                        <li>Analytics logging → Analytics Hub</li>
                      </ol>
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Changelog Tab */}
            <TabsContent value="changelog" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GitBranch className="h-5 w-5" />
                    Version History
                  </CardTitle>
                  <CardDescription>
                    Track all improvements and changes to the platform
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {changelog.map((version) => (
                      <div key={version.version} className="border-l-2 border-primary pl-6 pb-6 relative">
                        <div className="absolute -left-2 top-0 w-4 h-4 rounded-full bg-primary" />
                        <div className="flex items-center gap-3 mb-3">
                          <Badge variant={version.type === "major" ? "default" : "outline"}>
                            v{version.version}
                          </Badge>
                          <span className="text-sm text-muted-foreground">{version.date}</span>
                        </div>
                        <ul className="space-y-2">
                          {version.changes.map((change, idx) => (
                            <li key={idx} className="text-sm">
                              {change}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Roadmap Tab */}
            <TabsContent value="roadmap" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Development Roadmap
                  </CardTitle>
                  <CardDescription>
                    Planned features and improvements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-500" />
                        In Progress
                      </h3>
                      <ul className="space-y-2 ml-6">
                        <li className="flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-yellow-500 mt-1" />
                          <span className="text-sm">Multi-modal AI responses (text + voice + visuals)</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-yellow-500 mt-1" />
                          <span className="text-sm">Advanced analytics dashboard for user insights</span>
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-500" />
                        Planned (Q1 2025)
                      </h3>
                      <ul className="space-y-2 ml-6">
                        <li className="flex items-start gap-2">
                          <span className="h-4 w-4 border-2 border-blue-500 rounded mt-1" />
                          <span className="text-sm">Real-time collaborative coaching sessions</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="h-4 w-4 border-2 border-blue-500 rounded mt-1" />
                          <span className="text-sm">Custom voice cloning for personalized TTS</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="h-4 w-4 border-2 border-blue-500 rounded mt-1" />
                          <span className="text-sm">Mobile app (iOS & Android)</span>
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        Future Considerations
                      </h3>
                      <ul className="space-y-2 ml-6">
                        <li className="flex items-start gap-2">
                          <span className="h-4 w-4 border-2 border-gray-500 rounded mt-1" />
                          <span className="text-sm">AI-generated personalized transformation programs</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="h-4 w-4 border-2 border-gray-500 rounded mt-1" />
                          <span className="text-sm">Community features and group coaching</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="h-4 w-4 border-2 border-gray-500 rounded mt-1" />
                          <span className="text-sm">Integration with wearables (sleep, HRV, activity tracking)</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}
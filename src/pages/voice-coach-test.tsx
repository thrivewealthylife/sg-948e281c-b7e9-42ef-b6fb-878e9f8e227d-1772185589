import { VoiceCoach } from "@/components/chat/VoiceCoach";
import { AppLayout } from "@/components/AppLayout";
import Head from "next/head";

export default function VoiceCoachTestPage() {
  return (
    <AppLayout>
      <Head>
        <title>Voice Coach Test | Thrive Wealthy Life</title>
      </Head>
      <div className="container mx-auto py-12 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              AI Voice Coach
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Experience our advanced voice architecture with emotion detection, multi-language support,
              dynamic voice selection, and pillar-specific coaching contexts.
            </p>
          </div>
          
          <VoiceCoach />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-100 dark:bg-slate-900/50 p-6 rounded-lg text-sm">
              <h3 className="font-semibold mb-3 text-foreground flex items-center gap-2">
                🎯 Core Architecture
              </h3>
              <ul className="space-y-1 text-muted-foreground">
                <li>✅ Event-Driven Architecture</li>
                <li>✅ Real-time Streaming Pipeline</li>
                <li>✅ Intelligent Sentence-Boundary TTS</li>
                <li>✅ Audio Queue Management</li>
                <li>✅ Graceful Error Handling</li>
              </ul>
            </div>

            <div className="bg-slate-100 dark:bg-slate-900/50 p-6 rounded-lg text-sm">
              <h3 className="font-semibold mb-3 text-foreground flex items-center gap-2">
                🚀 New Features
              </h3>
              <ul className="space-y-1 text-muted-foreground">
                <li>✅ Emotion Detection from Voice</li>
                <li>✅ Multi-Language Support (4 languages)</li>
                <li>✅ Dynamic Voice Selection (11 personas)</li>
                <li>✅ Pillar-Specific Coaching (6 pillars)</li>
                <li>✅ Automatic Context Switching</li>
              </ul>
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
            <h3 className="font-semibold mb-3 text-blue-900 dark:text-blue-100 flex items-center gap-2">
              💡 Try These Test Scenarios
            </h3>
            <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
              <li><strong>Emotion Detection:</strong> Speak with different emotions (stressed, excited, calm) and watch the emotion badge update</li>
              <li><strong>Language Switching:</strong> Start in English, then switch to French/Spanish in settings</li>
              <li><strong>Pillar Auto-Switch:</strong> Talk about meditation (triggers Mind Mastery) or goals (triggers Opportunity Alignment)</li>
              <li><strong>Voice Personas:</strong> Switch between calm Sarah, energetic Marcus, or warm Emma in settings</li>
            </ul>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
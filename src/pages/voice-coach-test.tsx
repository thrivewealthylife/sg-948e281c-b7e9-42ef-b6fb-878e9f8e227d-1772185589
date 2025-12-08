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
                    Experience our new high-performance, event-driven voice architecture. 
                    Latency should be minimal, and the conversation should flow naturally.
                </p>
            </div>
            
            <VoiceCoach />
            
            <div className="bg-slate-100 dark:bg-slate-900/50 p-6 rounded-lg text-sm text-muted-foreground">
                <h3 className="font-semibold mb-2 text-foreground">Architecture Status:</h3>
                <ul className="list-disc list-inside space-y-1">
                    <li>✅ Event-Driven Architecture (Decoupled Services)</li>
                    <li>✅ Real-time Streaming Pipeline (OpenAI SSE Parser)</li>
                    <li>✅ Intelligent Sentence-Boundary TTS</li>
                    <li>✅ Audio Queue Management</li>
                    <li>✅ Graceful Error Handling</li>
                </ul>
            </div>
        </div>
      </div>
    </AppLayout>
  );
}
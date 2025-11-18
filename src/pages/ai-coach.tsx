import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/router";
import { NoemChatWidget } from "@/components/NoemChatWidget";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export default function AICoachPage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [pillarId, setPillarId] = useState<string>("30b118e0-0376-4125-a85e-c748486a77c8"); // Master Your Mind pillar
  const [pillarName, setPillarName] = useState<string>("AI Life Coach");

  useEffect(() => {
    if (!router.isReady) return;
    
    // Get pillar info from query params if provided
    const pillarNameParam = typeof router.query.pillarName === "string" ? router.query.pillarName : undefined;
    const pillarIdParam = typeof router.query.pillarId === "string" ? router.query.pillarId : undefined;

    if (pillarNameParam) {
      setPillarName(pillarNameParam);
    }
    if (pillarIdParam) {
      setPillarId(pillarIdParam);
    }
  }, [router.isReady, router.query]);

  if (!user) {
    return (
      <AppLayout hideTopMenu>
        <div className="min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
          <Card className="p-8 max-w-md w-full text-center space-y-4">
            <Sparkles className="w-16 h-16 mx-auto text-emerald-500" />
            <h2 className="text-2xl font-bold">Welcome to TWL AI Coach</h2>
            <p className="text-muted-foreground">
              Please sign in to access your personal AI coaching experience.
            </p>
            <Button onClick={() => router.push("/login")} className="w-full">
              Sign In
            </Button>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="h-[calc(100vh-8rem)] lg:h-[calc(100vh-4rem)]">
        <NoemChatWidget
          pillarId={pillarId}
          pillarName={pillarName}
          inline
          defaultOpen
          className="h-full w-full border-0 rounded-none"
        />
      </div>
    </AppLayout>
  );
}

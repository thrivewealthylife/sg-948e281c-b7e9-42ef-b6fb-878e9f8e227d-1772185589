import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { Loader2, ArrowLeft, Settings } from "lucide-react";
import { ChatKitWidget } from "@/components/chat/ChatKitWidget";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";

export default function AICoachPage() {
  const router = useRouter();
  const { user, profile } = useUniversalAuth();
  const [initialLoading, setInitialLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (user && profile) {
      setInitialLoading(false);
    }
  }, [user, profile]);

  const handleClose = () => {
    router.push("/today");
  };

  if (initialLoading) {
    return (
      <>
        <SEO 
          title="AI Coach - Thrive Wealthy Life"
          description="Your personal AI coach powered by ChatKit"
        />
        <div className="flex flex-col items-center justify-center h-screen gap-4 bg-background">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
          <p className="text-sm text-muted-foreground">Initializing your AI coach...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO 
        title="AI Coach - Thrive Wealthy Life"
        description="Your personal AI coach powered by ChatKit"
      />
      <div className="flex flex-col h-screen bg-background">
        {/* Header */}
        <div className="flex-shrink-0 w-full bg-background border-b">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClose}
                className="hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-lg font-semibold">TWL AI Coach</h1>
                <p className="text-xs text-muted-foreground">Powered by ChatKit</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSettings(!showSettings)}
              className="hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* ChatKit Widget */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full max-w-4xl mx-auto">
            <ChatKitWidget 
              userId={user?.id} 
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex-shrink-0 bg-background/80 backdrop-blur border-t border-slate-100 dark:border-slate-800">
          <div className="max-w-4xl mx-auto px-4 py-2">
            <p className="text-[10px] text-center text-muted-foreground/60 leading-tight">
              TWL AI provides general information only. Not medical, financial, therapeutic, or professional advice.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
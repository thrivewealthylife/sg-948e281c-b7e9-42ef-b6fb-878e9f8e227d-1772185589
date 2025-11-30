import { useState, useEffect } from "react";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, X, Share, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function PWAInstallPrompt() {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Check if user previously dismissed
    const isDismissed = localStorage.getItem("twl-pwa-dismissed") === "true";
    setDismissed(isDismissed);

    // Show prompt after 30 seconds if not dismissed and can install
    const timer = setTimeout(() => {
      if (canInstall && !isDismissed && !isInstalled) {
        setShowPrompt(true);
      }
    }, 30000);

    return () => clearTimeout(timer);
  }, [canInstall, isInstalled]);

  const handleInstall = async () => {
    const success = await promptInstall();
    if (success || isIOS) {
      setShowPrompt(false);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setDismissed(true);
    localStorage.setItem("twl-pwa-dismissed", "true");
  };

  if (!showPrompt || isInstalled || dismissed) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        transition={{ duration: 0.3 }}
        className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-4 sm:max-w-md"
      >
        <Card className="border-emerald-500/20 bg-gradient-to-br from-background to-muted shadow-2xl">
          <CardHeader className="relative pb-3">
            <button
              onClick={handleDismiss}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
            <CardTitle className="text-lg pr-8">Install Thrive Wealthy Life</CardTitle>
            <CardDescription>
              Get the full app experience with offline access, faster loading, and home screen access.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Features */}
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                <span>Works offline</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                <span>Faster performance</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                <span>Home screen access</span>
              </div>
            </div>

            {/* Install instructions */}
            {isIOS ? (
              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  To install on iOS:
                </p>
                <ol className="text-xs text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
                  <li>Tap the Share button <Share className="w-3 h-3 inline" /></li>
                  <li>Scroll down and tap "Add to Home Screen" <Plus className="w-3 h-3 inline" /></li>
                  <li>Tap "Add" in the top right corner</li>
                </ol>
              </div>
            ) : (
              <Button
                onClick={handleInstall}
                className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90 text-white"
              >
                <Download className="w-4 h-4 mr-2" />
                Install App
              </Button>
            )}

            <button
              onClick={handleDismiss}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Maybe later
            </button>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}

import { Wifi, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function OfflinePage() {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    setIsOnline(navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (isOnline) {
      router.push("/");
    }
  }, [isOnline, router]);

  const handleRetry = () => {
    if (navigator.onLine) {
      router.reload();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white px-4">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Animated offline icon */}
        <div className="relative inline-block">
          <div className="absolute inset-0 bg-red-500/20 rounded-full blur-2xl animate-pulse" />
          <div className="relative bg-gradient-to-br from-slate-800 to-slate-700 p-8 rounded-full border border-slate-600">
            <Wifi className="w-16 h-16 text-red-400" />
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            You're Offline
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed">
            It looks like you've lost your internet connection. Don't worry - some features are still available offline!
          </p>
        </div>

        {/* Features available offline */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 space-y-3 text-left">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Available Offline</h2>
          <ul className="space-y-2 text-sm text-slate-400">
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              View cached journal entries
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              Browse previously loaded content
            </li>
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              Access your saved practices
            </li>
          </ul>
        </div>

        {/* Online status indicator */}
        <div className="flex items-center justify-center gap-2 text-sm">
          <div className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-500" : "bg-red-500"} animate-pulse`} />
          <span className="text-slate-400">
            {isOnline ? "Connection restored!" : "Waiting for connection..."}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={handleRetry}
            className="flex-1 bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90 text-white font-medium py-6 rounded-xl"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry Connection
          </Button>
          <Button
            onClick={() => router.push("/")}
            variant="outline"
            className="flex-1 border-slate-600 hover:bg-slate-800 text-white py-6 rounded-xl"
          >
            <Home className="w-4 h-4 mr-2" />
            Go Home
          </Button>
        </div>

        {/* Tips */}
        <div className="text-xs text-slate-500 space-y-1">
          <p>💡 Tip: Check your WiFi or mobile data connection</p>
          <p>💡 Try moving to an area with better signal</p>
        </div>
      </div>
    </div>
  );
}
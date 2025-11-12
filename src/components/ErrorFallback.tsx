import React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export interface DefaultErrorFallbackProps {
  error?: Error;
  onReset?: () => void;
}

export function DefaultErrorFallback({ error, onReset }: DefaultErrorFallbackProps) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <Card className="max-w-xl w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="text-yellow-600" aria-hidden size={20} />
            Something went wrong
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            An unexpected error occurred. You can try to recover using the options below.
          </p>
          {error?.message ? (
            <pre className="bg-muted/60 text-xs p-3 rounded overflow-auto max-h-40" aria-live="polite">
              {error.message}
            </pre>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => {
                if (onReset) onReset();
              }}
              variant="default"
              className="gap-2"
            >
              <RefreshCw size={16} />
              Try again
            </Button>
            <Link href="/">
              <Button variant="outline" className="gap-2">
                <Home size={16} />
                Go home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import Head from "next/head";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

export default function Custom500() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Head>
        <title>Server error | Thrive Wealthy Life</title>
        <meta name="robots" content="noindex" />
      </Head>
      <Card className="max-w-xl w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="text-yellow-600" aria-hidden size={20} />
            Server error
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            We encountered an issue while loading this page. You can try again or return to the home page.
          </p>
          <div className="flex gap-3">
            <Button onClick={() => window.location.reload()} className="gap-2">
              <RefreshCw size={16} />
              Reload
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

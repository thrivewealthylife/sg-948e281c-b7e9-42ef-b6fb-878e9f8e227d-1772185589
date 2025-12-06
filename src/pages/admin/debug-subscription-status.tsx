import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Search, Loader2, CheckCircle2, AlertCircle, Info } from "lucide-react";

export default function DebugSubscriptionStatusPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const debugSubscription = async () => {
    if (!email.trim()) {
      setError("Please enter an email address");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/admin/debug-subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to debug subscription");
        return;
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Debug Subscription Status</h1>
          <p className="text-muted-foreground">
            Diagnose why a user is still showing "Free Plan" after purchasing a subscription
          </p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Search User</CardTitle>
            <CardDescription>
              Enter the user's email to check their subscription status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Input
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    debugSubscription();
                  }
                }}
                className="flex-1"
              />
              <Button
                onClick={debugSubscription}
                disabled={loading || !email.trim()}
                className="gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Debugging...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Debug
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result && (
          <div className="space-y-6">
            {/* User Profile */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  User Profile
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Email:</span>
                    <span className="text-sm">{result.user.email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">User ID:</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{result.user.id}</code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Current Plan:</span>
                    <Badge variant={result.user.profile.plan === "free" ? "destructive" : "default"}>
                      {result.user.profile.plan}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Subscription Status:</span>
                    <Badge>{result.user.profile.subscription_status || "N/A"}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Billing Interval:</span>
                    <span className="text-sm">{result.user.profile.billing_interval || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Last Updated:</span>
                    <span className="text-sm">{mounted ? new Date(result.user.profile.updated_at).toLocaleString() : "Loading..."}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stripe Customer */}
            {result.stripeCustomer && (
              <Card>
                <CardHeader>
                  <CardTitle>Stripe Customer</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Customer ID:</span>
                      <code className="text-xs bg-muted px-2 py-1 rounded">{result.stripeCustomer.id}</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Email:</span>
                      <span className="text-sm">{result.stripeCustomer.email}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Checkout Sessions */}
            {result.checkoutSessions && result.checkoutSessions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Checkout Sessions ({result.checkoutSessions.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.checkoutSessions.map((session: any, index: number) => (
                      <div key={session.id} className="p-4 border rounded-lg">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Session {index + 1}</span>
                            <Badge variant={session.status === "complete" ? "default" : "secondary"}>
                              {session.status}
                            </Badge>
                          </div>
                          <div className="text-xs space-y-1">
                            <div>ID: <code className="bg-muted px-1 rounded">{session.id}</code></div>
                            <div>Payment: <Badge variant={session.payment_status === "paid" ? "default" : "secondary"}>{session.payment_status}</Badge></div>
                            <div>Amount: {session.amount_total ? `${(session.amount_total / 100).toFixed(2)} ${session.currency.toUpperCase()}` : "N/A"}</div>
                            <div>Created: {mounted ? new Date(session.created).toLocaleString() : "Loading..."}</div>
                            <div>Metadata: {session.metadata ? JSON.stringify(session.metadata) : "None"}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Subscriptions */}
            {result.subscriptions && result.subscriptions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Subscriptions ({result.subscriptions.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.subscriptions.map((sub: any, index: number) => (
                      <div key={sub.id} className="p-4 border rounded-lg">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Subscription {index + 1}</span>
                            <Badge>{sub.status}</Badge>
                          </div>
                          <div className="text-xs space-y-1">
                            <div>ID: <code className="bg-muted px-1 rounded">{sub.id}</code></div>
                            <div>Created: {mounted ? new Date(sub.created).toLocaleString() : "Loading..."}</div>
                            <div>Period: {mounted ? `${new Date(sub.current_period_start).toLocaleDateString()} - ${new Date(sub.current_period_end).toLocaleDateString()}` : "Loading..."}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Diagnosis */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="w-5 h-5 text-blue-600" />
                  Diagnosis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 font-mono text-xs">
                  {result.diagnosis.map((line: string, index: number) => (
                    <div key={index} className={line.includes("⚠️") || line.includes("❌") ? "text-red-600" : ""}>
                      {line}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

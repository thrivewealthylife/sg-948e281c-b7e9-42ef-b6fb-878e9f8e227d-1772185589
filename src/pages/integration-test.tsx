import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { 
  CreditCard, 
  Mail, 
  Users, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  ExternalLink,
  Copy,
  Shield
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function IntegrationTestPage() {
  const { user, profile } = useUniversalAuth();
  const router = useRouter();
  const { toast } = useToast();

  // Stripe test state
  const [stripeTesting, setStripeTesting] = useState(false);
  const [stripeResult, setStripeResult] = useState<any>(null);

  // NinjaPipe test state
  const [ninjapipeTesting, setNinjapipeTesting] = useState(false);
  const [ninjapipeResult, setNinjapipeResult] = useState<any>(null);

  // Email test state
  const [emailTesting, setEmailTesting] = useState(false);
  const [emailResult, setEmailResult] = useState<any>(null);
  const [testEmailInput, setTestEmailInput] = useState(user?.email || "");

  // Check if user is admin
  const isAdmin = profile?.role && ["admin", "owner", "superadmin"].includes(profile.role);

  if (!user) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md">
            <CardContent className="p-6 text-center">
              <Shield className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
              <p className="font-semibold mb-2">Authentication Required</p>
              <p className="text-sm text-muted-foreground mb-4">
                Please sign in to access the integration test page
              </p>
              <Button onClick={() => router.push("/login")}>
                Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  if (!isAdmin) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="max-w-md">
            <CardContent className="p-6 text-center">
              <Shield className="w-12 h-12 mx-auto mb-3 text-red-500" />
              <p className="font-semibold mb-2">Admin Access Required</p>
              <p className="text-sm text-muted-foreground mb-4">
                You need administrator privileges to access this page
              </p>
              <Button onClick={() => router.push("/today")}>
                Go to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const testStripe = async () => {
    setStripeTesting(true);
    setStripeResult(null);

    try {
      const response = await fetch("/api/test/stripe-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId: "price_test_12345", // Use a test price ID
          userId: user.id,
          email: user.email,
        }),
      });

      const data = await response.json();
      setStripeResult(data);

      if (data.success && data.url) {
        toast({
          title: "Stripe Test Successful",
          description: "Test checkout session created. Opening in new tab...",
        });
        window.open(data.url, "_blank");
      }
    } catch (error: any) {
      setStripeResult({ error: error.message });
      toast({
        title: "Stripe Test Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setStripeTesting(false);
    }
  };

  const testNinjaPipe = async (action: "createLead" | "trackEvent") => {
    setNinjapipeTesting(true);
    setNinjapipeResult(null);

    try {
      const response = await fetch("/api/test/ninjapipe-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          email: user.email,
          name: profile?.full_name || "Test User",
          userId: user.id,
          eventName: "test_integration_event",
        }),
      });

      const data = await response.json();
      setNinjapipeResult(data);

      if (data.success) {
        toast({
          title: "NinjaPipe Test Successful",
          description: data.message,
        });
      }
    } catch (error: any) {
      setNinjapipeResult({ error: error.message });
      toast({
        title: "NinjaPipe Test Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setNinjapipeTesting(false);
    }
  };

  const runEmailTest = async (emailType: string) => {
    if (!testEmailInput) {
      toast({
        title: "Email Required",
        description: "Please enter an email address to test",
        variant: "destructive",
      });
      return;
    }

    setEmailTesting(true);
    setEmailResult(null);

    try {
      const response = await fetch("/api/test/email-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailType,
          recipientEmail: testEmailInput,
        }),
      });

      const data = await response.json();
      setEmailResult(data);

      if (data.success) {
        toast({
          title: "Email Test Successful",
          description: `${emailType} email sent to ${testEmailInput}`,
        });
      } else {
        toast({
          title: "Email Test Failed",
          description: data.error || "An unknown error occurred",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      setEmailResult({ error: error.message });
      toast({
        title: "Email Test Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setEmailTesting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Integration Testing</h1>
          <p className="text-muted-foreground mt-1">
            Test Stripe, NinjaPipe CRM, and Email Marketing integrations
          </p>
          <Badge className="mt-2">Admin Only</Badge>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Test Mode Active:</strong> All tests use test/sandbox modes. No real charges or data will be affected.
          </AlertDescription>
        </Alert>

        {/* Stripe Testing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Stripe Payment Testing
            </CardTitle>
            <CardDescription>
              Test Stripe checkout and webhook integration in test mode
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Test Checkout Session</Label>
              <p className="text-sm text-muted-foreground">
                Creates a test checkout session and opens it in a new tab
              </p>
              <Button
                onClick={testStripe}
                disabled={stripeTesting}
                className="gap-2"
              >
                {stripeTesting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Testing...</>
                ) : (
                  <><ExternalLink className="w-4 h-4" />Create Test Checkout</>
                )}
              </Button>
            </div>

            {stripeResult && (
              <div className="p-4 rounded-lg bg-muted space-y-3">
                <div className="flex items-start gap-2">
                  {stripeResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-sm">
                    <pre className="whitespace-pre-wrap font-mono text-xs">
                      {JSON.stringify(stripeResult, null, 2)}
                    </pre>
                  </div>
                </div>

                {stripeResult.testCards && (
                  <div className="pt-3 border-t space-y-2">
                    <p className="text-sm font-medium">Test Card Numbers:</p>
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span>Success: {stripeResult.testCards.success}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(stripeResult.testCards.success)}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Declined: {stripeResult.testCards.declined}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(stripeResult.testCards.declined)}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* NinjaPipe Testing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              NinjaPipe CRM Testing
            </CardTitle>
            <CardDescription>
              Test lead creation and event tracking in NinjaPipe
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Test Lead Creation</Label>
                <p className="text-sm text-muted-foreground">
                  Creates a test lead in your NinjaPipe CRM
                </p>
                <Button
                  onClick={() => testNinjaPipe("createLead")}
                  disabled={ninjapipeTesting}
                  variant="outline"
                  className="w-full"
                >
                  {ninjapipeTesting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Create Test Lead
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Test Event Tracking</Label>
                <p className="text-sm text-muted-foreground">
                  Tracks a test event in NinjaPipe
                </p>
                <Button
                  onClick={() => testNinjaPipe("trackEvent")}
                  disabled={ninjapipeTesting}
                  variant="outline"
                  className="w-full"
                >
                  {ninjapipeTesting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Track Test Event
                </Button>
              </div>
            </div>

            {ninjapipeResult && (
              <div className="p-4 rounded-lg bg-muted">
                <div className="flex items-start gap-2">
                  {ninjapipeResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-sm">
                    <pre className="whitespace-pre-wrap font-mono text-xs">
                      {JSON.stringify(ninjapipeResult, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Email Testing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Email Marketing Testing
            </CardTitle>
            <CardDescription>
              Test email delivery with Resend or SendGrid
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Test Email Address</Label>
              <Input
                type="email"
                value={testEmailInput}
                onChange={(e) => setTestEmailInput(e.target.value)}
                placeholder="your@email.com"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-3">
              <Button
                onClick={() => runEmailTest("welcome")}
                disabled={emailTesting}
                variant="outline"
                className="w-full"
              >
                {emailTesting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Welcome Email
              </Button>

              <Button
                onClick={() => runEmailTest("subscription")}
                disabled={emailTesting}
                variant="outline"
                className="w-full"
              >
                {emailTesting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Subscription Email
              </Button>

              <Button
                onClick={() => runEmailTest("payment")}
                disabled={emailTesting}
                variant="outline"
                className="w-full"
              >
                {emailTesting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Payment Receipt
              </Button>

              <Button
                onClick={() => runEmailTest("reengagement")}
                disabled={emailTesting}
                variant="outline"
                className="w-full"
              >
                {emailTesting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Re-engagement
              </Button>
            </div>

            {emailResult && (
              <div className="p-4 rounded-lg bg-muted">
                <div className="flex items-start gap-2">
                  {emailResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-sm">
                    <pre className="whitespace-pre-wrap font-mono text-xs">
                      {JSON.stringify(emailResult, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Setup Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Setup Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Stripe Test Mode:</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Use test API keys (sk_test_...)</li>
                <li>Use test card: 4242 4242 4242 4242</li>
                <li>Any future expiry date, any CVC</li>
                <li>Check webhook events in Stripe Dashboard</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2">NinjaPipe Setup:</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Add NINJAPIPE_API_KEY to environment</li>
                <li>Add NINJAPIPE_BASE_URL (optional)</li>
                <li>Test leads appear in your NinjaPipe dashboard</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Email Provider Setup:</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Add RESEND_API_KEY or SENDGRID_API_KEY</li>
                <li>Set EMAIL_PROVIDER=resend or EMAIL_PROVIDER=sendgrid</li>
                <li>Configure EMAIL_FROM with verified sender</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
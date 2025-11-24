
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Mail, Loader2, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TarventTestPage() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  const [emailType, setEmailType] = useState("welcome");
  const [testEmail, setTestEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [lastResult, setLastResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTarventConfigured, setIsTarventConfigured] = useState<boolean | null>(null);
  const [isCheckingConfig, setIsCheckingConfig] = useState(true);

  // Check if Tarvent is configured by testing the API
  useEffect(() => {
    const checkTarventConfig = async () => {
      try {
        const response = await fetch("/api/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "welcome",
            to: "config-test@example.com",
            data: { firstName: "Test" }
          })
        });
        
        const data = await response.json();
        
        // If we get a 500 with "Email service not configured", it's not configured
        // Otherwise, it's configured (even if the email fails for other reasons)
        setIsTarventConfigured(
          !(response.status === 500 && data.error?.includes("not configured"))
        );
      } catch (error) {
        // Network error - assume not configured
        setIsTarventConfigured(false);
      } finally {
        setIsCheckingConfig(false);
      }
    };

    checkTarventConfig();
  }, []);

  const handleSendTestEmail = async () => {
    if (!testEmail) {
      toast({
        title: "Email required",
        description: "Please enter a test email address",
        variant: "destructive"
      });
      return;
    }

    setIsSending(true);
    setLastResult(null);

    try {
      const response = await fetch("/api/test/tarvent-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: testEmail,
          type: emailType,
          firstName: "Test",
          planName: "Premium Plan",
          amount: 9900,
          currency: "usd"
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setLastResult({ success: true, message: data.message });
        toast({
          title: "Email sent! ✅",
          description: `Check ${testEmail} for the ${emailType} email`,
        });
      } else {
        setLastResult({ success: false, message: data.error || "Failed to send email" });
        toast({
          title: "Failed to send email",
          description: data.error || "Unknown error",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      setLastResult({ success: false, message: error.message });
      toast({
        title: "Error",
        description: "Network error - check console for details",
        variant: "destructive"
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AppLayout>
      <div className="container max-w-4xl mx-auto p-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Tarvent Email Testing</h1>
          <p className="text-muted-foreground">
            Test transactional email delivery before going live
          </p>
        </div>

        {/* Configuration Status */}
        {isCheckingConfig ? (
          <Alert>
            <Loader2 className="h-4 w-4 animate-spin" />
            <AlertTitle>Checking Configuration...</AlertTitle>
            <AlertDescription>
              Verifying Tarvent email service setup
            </AlertDescription>
          </Alert>
        ) : (
          <Alert variant={isTarventConfigured ? "default" : "destructive"}>
            {isTarventConfigured ? (
              <>
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Tarvent Configured ✅</AlertTitle>
                <AlertDescription>
                  Email service is properly configured and ready to send emails
                </AlertDescription>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" />
                <AlertTitle>Tarvent Not Configured ⚠️</AlertTitle>
                <AlertDescription>
                  Set <code>TARVENT_API_KEY</code> in <code>.env.local</code> to enable email sending.
                  This should be a server-side environment variable (no NEXT_PUBLIC_ prefix).
                </AlertDescription>
              </>
            )}
          </Alert>
        )}

        {/* Test Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Send Test Email
            </CardTitle>
            <CardDescription>
              Select an email type and enter a test email address
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-type">Email Type</Label>
              <Select value={emailType} onValueChange={setEmailType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="welcome">Welcome Email</SelectItem>
                  <SelectItem value="order">Order Confirmation</SelectItem>
                  <SelectItem value="password_reset">Password Reset</SelectItem>
                  <SelectItem value="upgrade">Upgrade Confirmation</SelectItem>
                  <SelectItem value="notification">Generic Notification</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="test-email">Test Email Address</Label>
              <Input
                id="test-email"
                type="email"
                placeholder="your.email@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Email will be sent to this address - use your own email to verify
              </p>
            </div>

            <Button 
              onClick={handleSendTestEmail} 
              disabled={isSending || !isTarventConfigured || isCheckingConfig}
              className="w-full"
            >
              {isSending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Send Test Email
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Last Result */}
        {lastResult && (
          <Alert variant={lastResult.success ? "default" : "destructive"}>
            {lastResult.success ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            <AlertTitle>{lastResult.success ? "Success!" : "Failed"}</AlertTitle>
            <AlertDescription>{lastResult.message}</AlertDescription>
          </Alert>
        )}

        {/* Email Type Details */}
        <Card>
          <CardHeader>
            <CardTitle>Email Type Details</CardTitle>
            <CardDescription>
              What each email type does and when it's triggered
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="border-l-4 border-green-500 pl-4 py-2">
                <h4 className="font-semibold flex items-center gap-2">
                  Welcome Email
                  <Badge variant="outline">welcome_email</Badge>
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Sent after user registration • Includes login link and getting started info
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Trigger:</strong> <code>AuthContext.tsx</code> after sign up
                </p>
              </div>

              <div className="border-l-4 border-blue-500 pl-4 py-2">
                <h4 className="font-semibold flex items-center gap-2">
                  Order Confirmation
                  <Badge variant="outline">order_confirmation</Badge>
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Sent after successful purchase • Includes order ID, amount, and plan details
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Trigger:</strong> <code>/api/billing/webhook.ts</code> on checkout complete
                </p>
              </div>

              <div className="border-l-4 border-orange-500 pl-4 py-2">
                <h4 className="font-semibold flex items-center gap-2">
                  Password Reset
                  <Badge variant="outline">password_reset</Badge>
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Sent when user requests password reset • Includes secure reset link
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Status:</strong> Template created, needs implementation
                </p>
              </div>

              <div className="border-l-4 border-purple-500 pl-4 py-2">
                <h4 className="font-semibold flex items-center gap-2">
                  Upgrade Confirmation
                  <Badge variant="outline">upgrade_confirmation</Badge>
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Sent when user upgrades to premium • Celebrates upgrade and shows new features
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Status:</strong> Template created, optional to implement
                </p>
              </div>

              <div className="border-l-4 border-gray-500 pl-4 py-2">
                <h4 className="font-semibold flex items-center gap-2">
                  Generic Notification
                  <Badge variant="outline">custom</Badge>
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Flexible notification email • Used for account updates and admin alerts
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Status:</strong> Available for custom use cases
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Testing Checklist */}
        <Card>
          <CardHeader>
            <CardTitle>Testing Checklist</CardTitle>
            <CardDescription>
              Complete these tests before going live
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Test welcome email arrives within 1 minute</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Test order confirmation with correct amount/plan</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ All template variables render correctly</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Links in emails work and go to correct URLs</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Emails display correctly on mobile devices</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Check spam folder - ensure proper SPF/DKIM setup</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Verify in Tarvent dashboard that emails are delivered</span>
              </div>
              <div className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" />
                <span>✅ Test with real registration and purchase flows</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Test with CURL */}
        <Card>
          <CardHeader>
            <CardTitle>Test with CURL</CardTitle>
            <CardDescription>
              Alternative testing method using command line
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="bg-muted p-4 rounded-md">
              <p className="text-xs text-muted-foreground mb-2">Welcome Email:</p>
              <code className="text-xs block">
                curl -X POST https://app.thrivewealthylife.com/api/test/tarvent-test \<br />
                &nbsp;&nbsp;-H "Content-Type: application/json" \<br />
                &nbsp;&nbsp;-d '{`{"email": "your@email.com", "type": "welcome"}`}'
              </code>
            </div>

            <div className="bg-muted p-4 rounded-md">
              <p className="text-xs text-muted-foreground mb-2">Order Confirmation:</p>
              <code className="text-xs block">
                curl -X POST https://app.thrivewealthylife.com/api/test/tarvent-test \<br />
                &nbsp;&nbsp;-H "Content-Type: application/json" \<br />
                &nbsp;&nbsp;-d '{`{"email": "your@email.com", "type": "order"}`}'
              </code>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

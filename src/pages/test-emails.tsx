import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Mail, CheckCircle2, XCircle } from "lucide-react";

interface EmailTestResult {
  type: string;
  status: "idle" | "loading" | "success" | "error";
  message?: string;
}

export default function TestEmailsPage() {
  const [email, setEmail] = useState("");
  const [results, setResults] = useState<Record<string, EmailTestResult>>({
    welcome: { type: "welcome", status: "idle" },
    passwordReset: { type: "password-reset", status: "idle" },
    subscription: { type: "subscription", status: "idle" },
    payment: { type: "payment", status: "idle" },
    order: { type: "order", status: "idle" },
  });

  const sendTestEmail = async (type: string, params: Record<string, any> = {}) => {
    if (!email) {
      alert("Please enter your email address first!");
      return;
    }

    setResults(prev => ({
      ...prev,
      [type]: { type, status: "loading" }
    }));

    try {
      const response = await fetch("/api/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: type === "passwordReset" ? "password-reset" : type,
          to: email,
          params,
        }),
      });

      const data = await response.json();

      setResults(prev => ({
        ...prev,
        [type]: {
          type,
          status: response.ok ? "success" : "error",
          message: data.message || data.error || "Unknown error"
        }
      }));
    } catch (error) {
      setResults(prev => ({
        ...prev,
        [type]: {
          type,
          status: "error",
          message: error instanceof Error ? error.message : "Network error"
        }
      }));
    }
  };

  const testAll = async () => {
    if (!email) {
      alert("Please enter your email address first!");
      return;
    }

    await sendTestEmail("welcome", { name: "Test User" });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await sendTestEmail("passwordReset", { 
      resetUrl: "https://app.thrivewealthylife.com/reset-password?token=test123" 
    });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await sendTestEmail("subscription", { planName: "Premium Monthly" });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await sendTestEmail("payment", {
      amount: "29.99",
      currency: "USD",
      invoiceNumber: `INV-${Date.now()}`,
      planName: "Premium Monthly"
    });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await sendTestEmail("order", {
      orderNumber: `ORD-${Date.now()}`,
      items: [
        { name: "Premium Monthly Subscription", quantity: 1, price: "29.99" }
      ],
      total: "29.99",
      currency: "USD"
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "loading":
        return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Mail className="h-5 w-5 text-gray-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            📧 Email Testing Dashboard
          </h1>
          <p className="text-gray-600">
            Test all your Thrive Wealthy Life email templates
          </p>
        </div>

        <Card className="border-2 border-blue-200 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50">
            <CardTitle>Email Configuration</CardTitle>
            <CardDescription>
              Provider: Resend | From: maf@thrivewealthylife.com
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <Label htmlFor="email">Your Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="text-lg"
              />
            </div>
            <Button 
              onClick={testAll} 
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              size="lg"
            >
              🚀 Test All Emails
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>🎉 Welcome Email</span>
                {getStatusIcon(results.welcome.status)}
              </CardTitle>
              <CardDescription>
                New user onboarding email
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => sendTestEmail("welcome", { name: "Test User" })}
                disabled={results.welcome.status === "loading"}
                className="w-full"
                variant="outline"
              >
                {results.welcome.status === "loading" ? "Sending..." : "Send Test"}
              </Button>
              {results.welcome.message && (
                <Alert variant={results.welcome.status === "success" ? "default" : "destructive"}>
                  <AlertDescription>{results.welcome.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>🔐 Password Reset</span>
                {getStatusIcon(results.passwordReset.status)}
              </CardTitle>
              <CardDescription>
                Password recovery email
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => sendTestEmail("passwordReset", {
                  resetUrl: "https://app.thrivewealthylife.com/reset-password?token=test123"
                })}
                disabled={results.passwordReset.status === "loading"}
                className="w-full"
                variant="outline"
              >
                {results.passwordReset.status === "loading" ? "Sending..." : "Send Test"}
              </Button>
              {results.passwordReset.message && (
                <Alert variant={results.passwordReset.status === "success" ? "default" : "destructive"}>
                  <AlertDescription>{results.passwordReset.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>🎊 Subscription</span>
                {getStatusIcon(results.subscription.status)}
              </CardTitle>
              <CardDescription>
                Plan activation confirmation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => sendTestEmail("subscription", { planName: "Premium Monthly" })}
                disabled={results.subscription.status === "loading"}
                className="w-full"
                variant="outline"
              >
                {results.subscription.status === "loading" ? "Sending..." : "Send Test"}
              </Button>
              {results.subscription.message && (
                <Alert variant={results.subscription.status === "success" ? "default" : "destructive"}>
                  <AlertDescription>{results.subscription.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>📧 Payment Receipt</span>
                {getStatusIcon(results.payment.status)}
              </CardTitle>
              <CardDescription>
                Transaction receipt email
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => sendTestEmail("payment", {
                  amount: "29.99",
                  currency: "USD",
                  invoiceNumber: `INV-${Date.now()}`,
                  planName: "Premium Monthly"
                })}
                disabled={results.payment.status === "loading"}
                className="w-full"
                variant="outline"
              >
                {results.payment.status === "loading" ? "Sending..." : "Send Test"}
              </Button>
              {results.payment.message && (
                <Alert variant={results.payment.status === "success" ? "default" : "destructive"}>
                  <AlertDescription>{results.payment.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>🎉 Order Confirmation</span>
                {getStatusIcon(results.order.status)}
              </CardTitle>
              <CardDescription>
                Purchase order confirmation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => sendTestEmail("order", {
                  orderNumber: `ORD-${Date.now()}`,
                  items: [
                    { name: "Premium Monthly Subscription", quantity: 1, price: "29.99" }
                  ],
                  total: "29.99",
                  currency: "USD"
                })}
                disabled={results.order.status === "loading"}
                className="w-full"
                variant="outline"
              >
                {results.order.status === "loading" ? "Sending..." : "Send Test"}
              </Button>
              {results.order.message && (
                <Alert variant={results.order.status === "success" ? "default" : "destructive"}>
                  <AlertDescription>{results.order.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>

        <Alert className="border-blue-200 bg-blue-50">
          <Mail className="h-4 w-4" />
          <AlertDescription>
            <strong>Testing Tips:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
              <li>Check your inbox and spam folder after sending</li>
              <li>Verify all links and buttons work correctly</li>
              <li>Test on mobile devices for responsive design</li>
              <li>Check images load properly</li>
              <li>Confirm branding and colors match expectations</li>
            </ul>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}
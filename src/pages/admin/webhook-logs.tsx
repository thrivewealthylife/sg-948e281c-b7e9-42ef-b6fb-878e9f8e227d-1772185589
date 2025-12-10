import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { CheckCircle, XCircle, ArrowLeft, ExternalLink, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WebhookConfig } from "@/components/admin/WebhookForm";
import { supabase } from "@/integrations/supabase/client";

// Local type definition to remove dependency on noemWebhookService
export interface WebhookLog {
    id: string;
    webhook_id: string | null;
    user_id: string;
    status_code: number;
    execution_time_ms: number;
    request_payload: any;
    response_payload: any;
    success: boolean;
    error_message: string | null;
    created_at: string;
}

const mockWebhookService = {
    async getUserWebhookLogs(userId: string, limit: number): Promise<WebhookLog[]> {
      console.warn("Mock Webhook Service: getUserWebhookLogs called. Returning empty array.");
      return [];
    },
    async getWebhooks(): Promise<WebhookConfig[]> {
      console.warn("Mock Webhook Service: getWebhooks called. Returning empty array.");
      return [];
    }
  };

export default function WebhookLogsPage() {
  const { user, profile, loading: authIsLoading } = useUniversalAuth();
  const router = useRouter();
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [selectedLog, setSelectedLog] = useState<WebhookLog | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Prevent hydration errors from date rendering
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Wait for auth to finish loading before checking user
    if (authIsLoading) return;

    // If not logged in, redirect to login
    if (!user) {
      router.push("/login");
      return;
    }

    // Load data for authenticated users (admin check will show access denied UI)
    loadData();
  }, [user, authIsLoading, router]);

  const loadData = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      // Use mock service since Noem is deprecated
      const [logsData, webhooksData] = await Promise.all([
        mockWebhookService.getUserWebhookLogs(user.id, 100),
        mockWebhookService.getWebhooks(),
      ]);
      setLogs(logsData);
      setWebhooks(webhooksData);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getWebhookName = (webhookId: string | null) => {
    if (!webhookId) return "Callback";
    const webhook = webhooks.find((w) => w.id === webhookId);
    return webhook?.name || "Unknown";
  };

  // Show loading spinner while checking authentication
  if (authIsLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
        </div>
      </AppLayout>
    );
  }

  // Wait for profile to be loaded before checking role
  if (!profile) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
        </div>
      </AppLayout>
    );
  }

  // Check if user has admin role
  const isAdmin = profile?.role === "admin" || profile?.role === "super_admin" || profile?.role === "owner";

  // Debug logging
  console.log("[Webhook Logs] Access check:", {
    userId: user?.id,
    email: user?.email,
    profileRole: profile?.role,
    isAdmin,
    profileExists: !!profile
  });

  // Show access denied for non-admin users
  if (!isAdmin) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertDescription>
              <strong>Access Denied</strong>
              <p className="mt-2">
                You do not have permission to view webhook logs. This page is restricted to administrators only.
              </p>
            </AlertDescription>
          </Alert>
          <div className="mt-6">
            <Button variant="outline" onClick={() => router.push("/")}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Return to Dashboard
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Show loading spinner while fetching data
  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <Button variant="ghost" onClick={() => router.push("/admin/webhooks")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Webhooks
          </Button>
          <h1 className="text-4xl font-bold text-foreground mb-2">Webhook Execution Logs</h1>
          <p className="text-muted-foreground">View detailed logs of all webhook executions (Noem feature disabled)</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Executions</CardTitle>
            <CardDescription>Last 100 webhook calls</CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No webhook executions found. This feature is currently disabled as it relied on the Noem.AI service.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => setSelectedLog(log)}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      {log.success ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{getWebhookName(log.webhook_id)}</p>
                          <Badge variant={log.success ? "default" : "destructive"}>{log.status_code}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {mounted ? new Date(log.created_at).toLocaleString() : "Loading..."}
                        </p>
                        {log.error_message && (
                          <p className="text-xs text-destructive mt-1">{log.error_message}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-muted-foreground">{log.execution_time_ms}ms</span>
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Log Details Dialog */}
        <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Webhook Execution Details</DialogTitle>
            </DialogHeader>
            {selectedLog && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2">Overview</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Webhook</p>
                      <p className="font-medium">{getWebhookName(selectedLog.webhook_id)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Status</p>
                      <Badge variant={selectedLog.success ? "default" : "destructive"}>
                        {selectedLog.status_code}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Execution Time</p>
                      <p className="font-medium">{selectedLog.execution_time_ms}ms</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Timestamp</p>
                      <p className="font-medium">{mounted ? new Date(selectedLog.created_at).toLocaleString() : "Loading..."}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Request Payload</h3>
                  <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.request_payload, null, 2)}
                  </pre>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Response Payload</h3>
                  <pre className="bg-muted p-4 rounded-lg text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.response_payload, null, 2)}
                  </pre>
                </div>

                {selectedLog.error_message && (
                  <div>
                    <h3 className="font-semibold mb-2 text-destructive">Error Message</h3>
                    <p className="bg-destructive/10 p-4 rounded-lg text-sm">{selectedLog.error_message}</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
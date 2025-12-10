import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WebhookForm, WebhookConfig } from "@/components/admin/WebhookForm";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { Plus, ExternalLink, Trash2, Edit2, Activity, CheckCircle, XCircle, Info, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { WebhookLog } from "./webhook-logs";

// Mock service since Noem is deprecated
const mockWebhookService = {
  async getWebhooks(): Promise<WebhookConfig[]> {
    console.warn("Mock Webhook Service: getWebhooks called. Returning empty array.");
    return [];
  },
  async getUserWebhookLogs(userId: string, limit: number): Promise<WebhookLog[]> {
    console.warn("Mock Webhook Service: getUserWebhookLogs called. Returning empty array.");
    return [];
  },
  async createWebhook(data: any): Promise<any> {
    console.warn("Mock Webhook Service: createWebhook called. No operation performed.");
    return data;
  },
  async updateWebhook(id: string, data: any): Promise<any> {
    console.warn("Mock Webhook Service: updateWebhook called. No operation performed.");
    return { id, ...data };
  },
  async deleteWebhook(id: string): Promise<void> {
    console.warn("Mock Webhook Service: deleteWebhook called. No operation performed.");
  }
};

export default function WebhooksAdminPage() {
  const { user, profile, loading: authIsLoading } = useUniversalAuth();
  const router = useRouter();
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [loading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<WebhookConfig | null>(null);
  const [deletingWebhook, setDeletingWebhook] = useState<WebhookConfig | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Prevent hydration errors from date rendering
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (authIsLoading) {
      return; // Wait for auth to finish loading
    }

    if (!user) {
      router.push("/login?redirect=/admin/webhooks");
      return;
    }

    // Wait for profile to be loaded before checking role
    if (!profile) {
      console.log("[Admin Webhooks] Waiting for profile to load...");
      return; // Keep showing loading state
    }

    // Debug logging to help diagnose issues
    console.log("[Admin Webhooks] User ID:", user.id);
    console.log("[Admin Webhooks] Profile:", profile);
    console.log("[Admin Webhooks] Profile Role:", profile.role);
    console.log("[Admin Webhooks] Is Admin?", profile.role === "admin");

    if (profile.role !== "admin" && profile.role !== "super_admin") {
      console.log("[Admin Webhooks] Access denied - user is not admin");
      setIsLoading(false); // Stop the data loading spinner to show access denied
      return;
    }

    // User is an admin, load data
    console.log("[Admin Webhooks] Admin access granted, loading data...");
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([loadWebhooks(), loadLogs()]);
      setIsLoading(false);
    };

    loadData();
  }, [user, profile, authIsLoading, router]);

  const loadWebhooks = async () => {
    try {
      const data = await mockWebhookService.getWebhooks();
      setWebhooks(data);
    } catch (error) {
      console.error("Error loading webhooks:", error);
    }
  };

  const loadLogs = async () => {
    if (!user) return;
    try {
      const data = await mockWebhookService.getUserWebhookLogs(user.id, 20);
      setLogs(data);
    } catch (error) {
      console.error("Error loading logs:", error);
    }
  };

  const handleCreateWebhook = () => {
    setEditingWebhook(null);
    setShowForm(true);
  };

  const handleEditWebhook = (webhook: WebhookConfig) => {
    setEditingWebhook(webhook);
    setShowForm(true);
  };

  const handleDeleteWebhook = async () => {
    if (!deletingWebhook?.id) return;

    try {
      await mockWebhookService.deleteWebhook(deletingWebhook.id);
      await loadWebhooks();
      setDeletingWebhook(null);
    } catch (error) {
      console.error("Error deleting webhook:", error);
    }
  };

  const handleSubmit = async (formData: any) => {
    try {
      setIsSubmitting(true);
      const webhookData = {
        ...formData,
        headers: JSON.parse(formData.headers),
      };

      if (editingWebhook?.id) {
        await mockWebhookService.updateWebhook(editingWebhook.id, webhookData);
      } else {
        await mockWebhookService.createWebhook(webhookData);
      }

      await loadWebhooks();
      setShowForm(false);
      setEditingWebhook(null);
    } catch (error) {
      console.error("Error saving webhook:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderLoading = () => (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
    </div>
  );

  const renderAccessDenied = () => (
    <div className="container mx-auto px-4 py-8 max-w-2xl text-center">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Access Denied</CardTitle>
        </CardHeader>
        <CardContent>
          <ShieldAlert className="h-12 w-12 text-destructive mx-auto mb-4" />
          <p className="text-muted-foreground">You do not have permission to view this page.</p>
          <Button onClick={() => router.push("/")} className="mt-6">Go to Dashboard</Button>
        </CardContent>
      </Card>
    </div>
  );

  if (authIsLoading || !mounted) {
    return <AppLayout>{renderLoading()}</AppLayout>;
  }

  if (!user) {
    return <AppLayout>{renderLoading()}</AppLayout>;
  }

  // Wait for profile to be loaded before checking role
  if (!profile) {
    return <AppLayout>{renderLoading()}</AppLayout>;
  }

  if (profile.role !== "admin" && profile.role !== "super_admin") {
    return <AppLayout>{renderAccessDenied()}</AppLayout>;
  }

  if (loading) {
    return <AppLayout>{renderLoading()}</AppLayout>;
  }

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2">Webhooks</h1>
              <p className="text-muted-foreground">
                This feature is currently disabled as it relied on the Noem.AI service.
              </p>
            </div>
            <Button onClick={handleCreateWebhook} disabled className="bg-gradient-to-r from-brand-primary to-brand-secondary">
              <Plus className="mr-2 h-4 w-4" /> New Webhook
            </Button>
          </div>

          {/* Documentation Alert */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              The Webhook feature allowed the AI Coach to call external APIs. It has been temporarily disabled following the removal of the Noem.AI integration.
            </AlertDescription>
          </Alert>
        </div>

        {/* Webhooks List */}
        <div className="grid gap-6 mb-8">
          {webhooks.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No webhooks configured</h3>
                <p className="text-muted-foreground mb-4">Create your first webhook to get started</p>
                <Button onClick={handleCreateWebhook} variant="outline" disabled>
                  <Plus className="mr-2 h-4 w-4" /> Create Webhook
                </Button>
              </CardContent>
            </Card>
          ) : (
            webhooks.map((webhook) => (
              <Card key={webhook.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle>{webhook.name}</CardTitle>
                        <Badge variant={webhook.is_active ? "default" : "secondary"}>
                          {webhook.is_active ? "Active" : "Inactive"}
                        </Badge>
                        <Badge variant="outline">{webhook.method}</Badge>
                      </div>
                      <CardDescription>{webhook.description}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEditWebhook(webhook)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeletingWebhook(webhook)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium mb-1">Endpoint</p>
                      <code className="text-xs bg-muted px-2 py-1 rounded">{webhook.endpoint_url}</code>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Data Properties ({webhook.data_properties.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {webhook.data_properties.map((prop, idx) => (
                          <Badge key={idx} variant="outline">
                            {prop.name}
                            {prop.required && <span className="text-destructive ml-1">*</span>}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Recent Logs */}
        {logs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Recent Webhook Executions</CardTitle>
              <CardDescription>Last 20 webhook calls</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {log.success ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-destructive" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {log.webhook_id ? webhooks.find((w) => w.id === log.webhook_id)?.name : "Callback"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {mounted ? new Date(log.created_at).toLocaleString() : "Loading..."}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={log.success ? "default" : "destructive"}>{log.status_code}</Badge>
                      <span className="text-xs text-muted-foreground">{log.execution_time_ms}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingWebhook ? "Edit Webhook" : "Create New Webhook"}</DialogTitle>
              <DialogDescription>
                Configure a REST API endpoint that your AI Coach can call during conversations
              </DialogDescription>
            </DialogHeader>
            <WebhookForm
              initialData={editingWebhook}
              onSubmit={handleSubmit}
              onCancel={() => setShowForm(false)}
              isSubmitting={isSubmitting}
            />
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deletingWebhook} onOpenChange={() => setDeletingWebhook(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Webhook</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{deletingWebhook?.name}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteWebhook} className="bg-destructive text-destructive-foreground">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
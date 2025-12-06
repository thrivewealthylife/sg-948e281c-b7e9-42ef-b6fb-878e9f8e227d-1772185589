import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Copy, Eye, EyeOff, Trash2, RefreshCw } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface OAuthClient {
  id: string;
  client_id: string;
  client_secret: string;
  name: string;
  description: string | null;
  redirect_uris: string[];
  allowed_scopes: string[] | null;
  icon_url: string | null;
  website_url: string | null;
  is_active: boolean;
  created_at: string;
}

export default function OAuthClientsPage() {
  const router = useRouter();
  const { user, profile } = useUniversalAuth();
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<OAuthClient[]>([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    redirect_uris: "",
    allowed_scopes: "read",
    icon_url: "",
    website_url: "",
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    if (profile && profile.role !== "admin") {
      router.push("/today");
      return;
    }

    loadOAuthClients();
  }, [user, profile]);

  const loadOAuthClients = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("oauth_clients")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      const clientsData = data?.map(client => ({
        ...client,
        description: client.description ?? null,
        allowed_scopes: client.allowed_scopes ?? [],
        icon_url: client.icon_url ?? null,
        website_url: client.website_url ?? null,
      })) || [];

      setClients(clientsData as OAuthClient[]);
    } catch (error) {
      console.error("Error loading OAuth clients:", error);
      toast({
        title: "Error",
        description: "Failed to load OAuth clients",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateClientCredentials = () => {
    const clientId = `twl_${crypto.randomUUID().replace(/-/g, "")}`;
    const clientSecret = `secret_${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "")}`;
    return { clientId, clientSecret };
  };

  const handleAddClient = async () => {
    try {
      const { clientId, clientSecret } = generateClientCredentials();
      
      const { error } = await supabase
        .from("oauth_clients")
        .insert({
          client_id: clientId,
          client_secret: clientSecret,
          name: formData.name,
          description: formData.description,
          redirect_uris: formData.redirect_uris.split("\n").filter(Boolean),
          allowed_scopes: formData.allowed_scopes.split(" ").filter(Boolean),
          icon_url: formData.icon_url || null,
          website_url: formData.website_url || null,
          is_active: true,
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "OAuth client created successfully",
      });

      setShowAddDialog(false);
      setFormData({
        name: "",
        description: "",
        redirect_uris: "",
        allowed_scopes: "read",
        icon_url: "",
        website_url: "",
      });
      loadOAuthClients();
    } catch (error) {
      console.error("Error creating OAuth client:", error);
      toast({
        title: "Error",
        description: "Failed to create OAuth client",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!confirm("Are you sure you want to delete this OAuth client? This action cannot be undone.")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("oauth_clients")
        .delete()
        .eq("client_id", clientId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "OAuth client deleted successfully",
      });

      loadOAuthClients();
    } catch (error) {
      console.error("Error deleting OAuth client:", error);
      toast({
        title: "Error",
        description: "Failed to delete OAuth client",
        variant: "destructive",
      });
    }
  };

  const handleRegenerateSecret = async (clientId: string) => {
    if (!confirm("Are you sure you want to regenerate the client secret? The old secret will stop working immediately.")) {
      return;
    }

    try {
      const { clientSecret } = generateClientCredentials();
      
      const { error } = await supabase
        .from("oauth_clients")
        .update({ client_secret: clientSecret })
        .eq("client_id", clientId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Client secret regenerated successfully",
      });

      loadOAuthClients();
    } catch (error) {
      console.error("Error regenerating secret:", error);
      toast({
        title: "Error",
        description: "Failed to regenerate client secret",
        variant: "destructive",
      });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: `${label} copied to clipboard`,
    });
  };

  const toggleSecretVisibility = (clientId: string) => {
    setShowSecrets(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">OAuth Clients</h1>
            <p className="text-muted-foreground mt-1">
              Manage third-party applications that can access user data via OAuth
            </p>
          </div>
          
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add OAuth Client
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New OAuth Client</DialogTitle>
                <DialogDescription>
                  Register a new application that will use OAuth to access user data
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Application Name</Label>
                  <Input
                    id="name"
                    placeholder="TWL AI Assistant"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="AI-powered coaching assistant that helps users achieve their goals"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="redirect_uris">Redirect URIs (one per line)</Label>
                  <Textarea
                    id="redirect_uris"
                    placeholder="https://twlai.example.com/oauth/callback"
                    value={formData.redirect_uris}
                    onChange={(e) => setFormData({ ...formData, redirect_uris: e.target.value })}
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    After authorization, users will be redirected to one of these URIs
                  </p>
                </div>

                <div>
                  <Label htmlFor="allowed_scopes">Allowed Scopes (space-separated)</Label>
                  <Input
                    id="allowed_scopes"
                    placeholder="read write profile:read content:write"
                    value={formData.allowed_scopes}
                    onChange={(e) => setFormData({ ...formData, allowed_scopes: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Available scopes: read, write, profile:read, content:read, content:write, habits:read, habits:write
                  </p>
                </div>

                <div>
                  <Label htmlFor="website_url">Website URL (optional)</Label>
                  <Input
                    id="website_url"
                    placeholder="https://twlai.example.com"
                    value={formData.website_url}
                    onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="icon_url">Icon URL (optional)</Label>
                  <Input
                    id="icon_url"
                    placeholder="https://twlai.example.com/icon.png"
                    value={formData.icon_url}
                    onChange={(e) => setFormData({ ...formData, icon_url: e.target.value })}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddClient} disabled={!formData.name || !formData.redirect_uris}>
                  Create Client
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {clients.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">No OAuth clients registered yet</p>
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Client
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {clients.map((client) => (
              <Card key={client.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {client.icon_url && (
                        <img 
                          src={client.icon_url} 
                          alt={client.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      )}
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {client.name}
                          <Badge variant={client.is_active ? "default" : "secondary"}>
                            {client.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </CardTitle>
                        <CardDescription>{client.description ?? "No description provided."}</CardDescription>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClient(client.client_id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Client ID</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="flex-1 px-3 py-2 bg-muted rounded text-sm font-mono">
                          {client.client_id}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(client.client_id, "Client ID")}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-muted-foreground">Client Secret</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="flex-1 px-3 py-2 bg-muted rounded text-sm font-mono">
                          {showSecrets[client.client_id]
                            ? client.client_secret
                            : "••••••••••••••••••••••••••••••••"}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => toggleSecretVisibility(client.client_id)}
                        >
                          {showSecrets[client.client_id] ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(client.client_secret, "Client Secret")}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRegenerateSecret(client.client_id)}
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs text-muted-foreground">Redirect URIs</Label>
                    <div className="mt-1 space-y-1">
                      {(client.redirect_uris || []).map((uri, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <code className="flex-1 px-3 py-2 bg-muted rounded text-sm font-mono">
                            {uri}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs text-muted-foreground">Allowed Scopes</Label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {(client.allowed_scopes || []).map((scope, index) => (
                        <Badge key={index} variant="secondary">
                          {scope}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {client.website_url && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Website</Label>
                      <a
                        href={client.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-500 hover:underline mt-1 block"
                      >
                        {client.website_url}
                      </a>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    Created {mounted ? new Date(client.created_at).toLocaleDateString() : "Loading..."}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card className="mt-8">
          <CardHeader>
            <CardTitle>OAuth Implementation Guide</CardTitle>
            <CardDescription>How to integrate with Thrive Wealthy Life OAuth</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">1. Authorization Request</h3>
              <code className="block bg-muted p-3 rounded text-sm">
                GET https://app.thrivewealthylife.com/oauth/consent?<br />
                &nbsp;&nbsp;client_id=YOUR_CLIENT_ID&<br />
                &nbsp;&nbsp;redirect_uri=YOUR_REDIRECT_URI&<br />
                &nbsp;&nbsp;response_type=code&<br />
                &nbsp;&nbsp;scope=read%20write&<br />
                &nbsp;&nbsp;state=RANDOM_STATE
              </code>
            </div>

            <div>
              <h3 className="font-semibold mb-2">2. Token Exchange</h3>
              <code className="block bg-muted p-3 rounded text-sm">
                POST https://app.thrivewealthylife.com/api/oauth/token<br />
                Content-Type: application/json<br />
                <br />
                {JSON.stringify({
                  grant_type: "authorization_code",
                  code: "AUTHORIZATION_CODE",
                  client_id: "YOUR_CLIENT_ID",
                  client_secret: "YOUR_CLIENT_SECRET",
                  redirect_uri: "YOUR_REDIRECT_URI"
                }, null, 2)}
              </code>
            </div>

            <div>
              <h3 className="font-semibold mb-2">3. Use Access Token</h3>
              <code className="block bg-muted p-3 rounded text-sm">
                Authorization: Bearer YOUR_ACCESS_TOKEN
              </code>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

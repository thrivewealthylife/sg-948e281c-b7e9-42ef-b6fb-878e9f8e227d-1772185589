import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import {
  Settings,
  Sparkles,
  Webhook,
  TestTube,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Copy,
  ExternalLink,
  Bot,
  Brain,
  Code,
  MessageSquare,
  History,
  Save,
  RefreshCw,
  AlertTriangle,
  Shield,
  Users,
  Trash2
} from "lucide-react";
import { pillarsService } from "@/services/pillarsService";
import { masterAgentService } from "@/services/masterAgentService";
import { pillarAgentService, type PillarAgentWithSections } from "@/services/pillarAgentService";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isSuperAdmin } from "@/lib/super-admin";
import { isUserAdmin } from "@/lib/admin-whitelist";

interface AIConfig {
  provider: "noem" | "openai" | "hybrid";
  noemApiKey: string;
  noemAgentId: string;
  openaiApiKey: string;
  openaiModel: string;
  customModelId?: string;
  customSystemPrompt: string;
  temperature: number;
  maxTokens: number;
}

export default function AIWorkspacePage() {
  const router = useRouter();
  const { user, profile } = useUniversalAuth();
  
  // UPDATED: Check for super admin, owner, or admin role
  const isAdmin = (
    isSuperAdmin(user?.email) || 
    isUserAdmin(user?.email, profile?.role) ||
    profile?.role === "owner" ||
    profile?.role === "admin"
  );
  
  const [activeTab, setActiveTab] = useState("overview");
  const [config, setConfig] = useState<AIConfig>({
    provider: "hybrid",
    noemApiKey: "",
    noemAgentId: "",
    openaiApiKey: "",
    openaiModel: "gpt-4-turbo-preview",
    customSystemPrompt: "",
    temperature: 0.7,
    maxTokens: 1000
  });
  const [originalConfig, setOriginalConfig] = useState<AIConfig>(config);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const [showRestartNotice, setShowRestartNotice] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState<null | { ok: boolean; checks: Array<{ name: string; status: string; detail?: string }>; timestamp: string }>(null);
  
  // Agent management state
  const [pillars, setPillars] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<any | null>(null);
  const [agentSections, setAgentSections] = useState<Record<string, string>>({});
  const [savingAgent, setSavingAgent] = useState(false);
  const [loadingAgents, setLoadingAgents] = useState(false);

  // Master agent state
  const [masterAgentSections, setMasterAgentSections] = useState<Record<string, string>>({});
  const [masterAgentLoaded, setMasterAgentLoaded] = useState(false);
  const [savingMasterAgent, setSavingMasterAgent] = useState(false);
  const [showMasterAgentConfig, setShowMasterAgentConfig] = useState(false);

  // NEW: Duplication dialog state
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [duplicateSourceAgent, setDuplicateSourceAgent] = useState<any | null>(null);
  const [duplicateTargetPillarId, setDuplicateTargetPillarId] = useState<string>("");
  const [duplicating, setDuplicating] = useState(false);

  // NEW: Delete confirmation state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadConfiguration();
    loadPillars();
    if (isAdmin) {
      loadAgents();
      loadMasterAgent();
    }
  }, [isAdmin]);

  const loadConfiguration = () => {
    const loadedConfig = {
      provider: (process.env.NEXT_PUBLIC_AI_PROVIDER as any) || "hybrid",
      noemApiKey: process.env.NEXT_PUBLIC_NOEM_AI_API_KEY || "",
      noemAgentId: process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || "",
      openaiApiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY || "",
      openaiModel: process.env.NEXT_PUBLIC_OPENAI_MODEL || "gpt-4-turbo-preview",
      customModelId: localStorage.getItem("twl-ai-custom-model-id") || "",
      customSystemPrompt: localStorage.getItem("twl-custom-system-prompt") || "",
      temperature: parseFloat(localStorage.getItem("twl-ai-temperature") || "0.7"),
      maxTokens: parseInt(localStorage.getItem("twl-ai-max-tokens") || "1000")
    } as AIConfig;
    setConfig(loadedConfig);
    setOriginalConfig(loadedConfig);
  };
  
  const loadPillars = async () => {
    const rows = await pillarsService.getAllPillars();
    const mapped = (rows || []).map(p => ({ 
      id: p.id, 
      name: (p as any).name || p.slug || p.id, 
      slug: (p as any).slug || p.id 
    }));
    setPillars(mapped);
  };

  const loadAgents = async () => {
    setLoadingAgents(true);
    try {
      const allAgents = await pillarAgentService.getAllAgents();
      setAgents(allAgents);
    } catch (error) {
      console.error("Error loading agents:", error);
    } finally {
      setLoadingAgents(false);
    }
  };

  const loadMasterAgent = async () => {
    try {
      const sections = await masterAgentService.getMasterAgentSections();
      const sectionMap: Record<string, string> = {};
      sections.forEach(section => {
        sectionMap[section.section_key] = section.section_content;
      });
      setMasterAgentSections(sectionMap);
      setMasterAgentLoaded(true);
    } catch (error) {
      console.error("Error loading master agent:", error);
      setMasterAgentLoaded(true); // Still allow UI to render
    }
  };

  const handleSaveMasterAgent = async () => {
    setSavingMasterAgent(true);
    try {
      await masterAgentService.upsertMasterAgent(masterAgentSections);
      alert("Master Agent configuration saved successfully! This will now apply to all general coaching conversations.");
    } catch (error) {
      console.error("Error saving master agent:", error);
      alert("Failed to save master agent: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setSavingMasterAgent(false);
    }
  };

  const handleSelectAgent = (pillarId: string) => {
    const agent = agents.find(a => a.pillar_id === pillarId);
    
    if (agent) {
      setSelectedAgent(agent);
      const sections: Record<string, string> = {};
      agent.sections.forEach((section:any) => {
        sections[section.section_key] = section.section_content ?? "";
      });
      setAgentSections(sections);
    } else {
        // This pillar doesn't have an agent configured yet.
        // We can create a "draft" agent state to allow configuration.
        const pillar = pillars.find(p => p.id === pillarId);
        if (pillar) {
            setSelectedAgent({
                // Create a draft object that matches the expected structure
                pillar_id: pillar.id,
                agent_name: `${pillar.name} Coach`,
                is_active: true,
                sections: [],
            });
            setAgentSections({});
        }
    }
  };

  const handleSaveAgent = async () => {
    if (!selectedAgent?.pillar_id) {
      alert("A pillar must be selected to save an agent.");
      return;
    }

    const pillarId = selectedAgent.pillar_id;
    const pillarName = pillars.find(p => p.id === pillarId)?.name || 'Agent';

    setSavingAgent(true);
    try {
      await pillarAgentService.upsertAgent(pillarId, {
        agent_name: `${pillarName} Coach`,
        is_active: true,
        sections: agentSections
      });

      await loadAgents();
      alert("Agent instructions saved successfully! These will now apply to all users.");
    } catch (error) {
      console.error("Error saving agent:", error);
      alert("Failed to save agent: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setSavingAgent(false);
    }
  };

  // NEW: Handle duplicate agent workflow
  const handleDuplicateAgent = (agent: any) => {
    setDuplicateSourceAgent(agent);
    setDuplicateTargetPillarId("");
    setShowDuplicateDialog(true);
  };

  const handleConfirmDuplication = async () => {
    if (!duplicateSourceAgent || !duplicateTargetPillarId) return;

    const targetPillar = pillars.find(p => p.id === duplicateTargetPillarId);
    if (!targetPillar) return;

    setDuplicating(true);
    try {
      // Check if target pillar already has an agent
      const existingAgent = agents.find(a => a.pillar_id === duplicateTargetPillarId);
      if (existingAgent) {
        const confirm = window.confirm(
          `"${targetPillar.name}" already has an agent configured. Do you want to overwrite it with the duplicated configuration?`
        );
        if (!confirm) {
          setDuplicating(false);
          return;
        }
      }

      // Copy sections from source agent
      const sections: Record<string, string> = {};
      duplicateSourceAgent.sections.forEach((section: any) => {
        sections[section.section_key] = section.section_content ?? "";
      });

      // Set as selected agent for editing
      setSelectedAgent({
        id: existingAgent?.id || '',
        pillar_id: targetPillar.id,
        agent_name: `${targetPillar.name} Coach`,
        agent_description: null,
        created_by: null,
        is_active: true,
        created_at: existingAgent?.created_at || '',
        updated_at: existingAgent?.updated_at || '',
        sections: existingAgent?.sections || [],
      });
      setAgentSections(sections);

      // Close dialog and show editor
      setShowDuplicateDialog(false);
      setDuplicating(false);

      // Scroll to agent editor
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);

      alert(`Agent configuration duplicated to "${targetPillar.name}"! Review and save when ready.`);
    } catch (error) {
      console.error("Error duplicating agent:", error);
      alert("Failed to duplicate agent: " + (error instanceof Error ? error.message : "Unknown error"));
      setDuplicating(false);
    }
  };

  // NEW: Handle delete agent
  const handleDeleteAgent = (agent: any) => {
    setAgentToDelete(agent);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!agentToDelete?.pillar_id) return;

    const pillarName = pillars.find(p => p.id === agentToDelete.pillar_id)?.name || 'this agent';

    setDeleting(true);
    try {
      const success = await pillarAgentService.deleteAgent(agentToDelete.pillar_id);
      
      if (success) {
        await loadAgents();
        setShowDeleteDialog(false);
        setAgentToDelete(null);
        
        // Clear editor if we're deleting the currently selected agent
        if (selectedAgent?.pillar_id === agentToDelete.pillar_id) {
          setSelectedAgent(null);
          setAgentSections({});
        }

        alert(`Successfully deleted "${pillarName} Coach" configuration.`);
      } else {
        throw new Error("Delete operation returned false");
      }
    } catch (error) {
      console.error("Error deleting agent:", error);
      alert("Failed to delete agent: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveConfiguration = async () => {
    setSaving(true);
    try {
      localStorage.setItem("twl-custom-system-prompt", config.customSystemPrompt);
      localStorage.setItem("twl-ai-temperature", config.temperature.toString());
      localStorage.setItem("twl-ai-max-tokens", config.maxTokens.toString());
      localStorage.setItem("twl-ai-custom-model-id", (config.customModelId || "").toString());

      if (config.openaiApiKey !== originalConfig.openaiApiKey && config.openaiApiKey) {
        await saveEnvVariable("NEXT_PUBLIC_OPENAI_API_KEY", config.openaiApiKey);
        await saveEnvVariable("OPENAI_API_KEY", config.openaiApiKey);
      }

      if (config.noemApiKey !== originalConfig.noemApiKey && config.noemApiKey) {
        await saveEnvVariable("NEXT_PUBLIC_NOEM_AI_API_KEY", config.noemApiKey);
        await saveEnvVariable("NOEM_API_KEY", config.noemApiKey);
      }

      if (config.noemAgentId !== originalConfig.noemAgentId && config.noemAgentId) {
        await saveEnvVariable("NEXT_PUBLIC_NOEM_AI_AGENT_ID", config.noemAgentId);
      }

      if (config.provider !== originalConfig.provider) {
        await saveEnvVariable("NEXT_PUBLIC_AI_PROVIDER", config.provider);
      }

      setOriginalConfig(config);
      setHasUnsavedChanges(false);
      setShowRestartNotice(true);
      setSaving(false);
    } catch (error) {
      setSaving(false);
      alert("Failed to save configuration: " + (error instanceof Error ? error.message : "Unknown error"));
    }
  };

  const saveEnvVariable = async (key: string, value: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Not authenticated");

    const response = await fetch("/api/admin/update-env", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`
      },
      body: JSON.stringify({ key, value })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to save");
    }

    return response.json();
  };

  const testAIProvider = async (provider: "noem" | "openai") => {
    setTesting(true);
    setTestResult(null);

    try {
      const startTime = Date.now();
      const endpoint = provider === "noem" ? "/api/noem/chat" : "/api/openai/chat";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(provider === "noem" && {
            agent_id: config.noemAgentId,
            session_id: "test-" + Date.now(),
            message: "Test connection"
          }),
          ...(provider === "openai" && {
            messages: [
              { role: "system", content: "You are a helpful assistant." },
              { role: "user", content: "Test connection" }
            ],
            model: config.openaiModel
          })
        })
      });

      const responseTime = Date.now() - startTime;
      const data = await response.json();

      setTestResult({
        provider,
        success: response.ok,
        status: response.status,
        responseTime: responseTime + "ms",
        response: data
      });
    } catch (error) {
      setTestResult({
        provider,
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      });
    } finally {
      setTesting(false);
    }
  };

  const copyToClipboard = (text: string, item: string) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(item);
    setTimeout(() => setCopiedItem(null), 2000);
  };

  const validateAgentId = (agentId: string): { valid: boolean; message: string } => {
    if (!agentId) return { valid: false, message: "Agent ID is empty" };
    if (agentId.includes(" ")) return { valid: false, message: "Contains spaces (should be alphanumeric)" };
    if (agentId.length > 50) return { valid: false, message: "Too long (might be API key)" };
    if (agentId.length < 10) return { valid: false, message: "Too short" };
    if (/^[a-zA-Z0-9_-]+$/.test(agentId)) return { valid: true, message: "Valid format" };
    return { valid: false, message: "Contains invalid characters" };
  };

  const agentValidation = validateAgentId(config.noemAgentId);
  
  const sectionFramework = [
      { key: "identity_role", label: "1. Identity & Role", placeholder: "Who is this AI coach? What's their primary identity?" },
      { key: "core_mission", label: "2. Core Mission", placeholder: "What is the coach's main purpose and goal?" },
      { key: "coaching_style", label: "3. Coaching Style", placeholder: "How should the coach interact with users?" },
      { key: "key_principles", label: "4. Key Principles", placeholder: "What are the foundational principles?" },
      { key: "conversation_flow", label: "5. Conversation Flow", placeholder: "How should conversations be structured?" },
      { key: "response_patterns", label: "6. Response Patterns", placeholder: "What patterns should responses follow?" },
      { key: "tools_practices", label: "7. Tools & Practices", placeholder: "What tools and practices to recommend?" },
      { key: "language_tone", label: "8. Language & Tone", placeholder: "What language style and tone to use?" },
      { key: "boundaries_safety", label: "9. Boundaries & Safety", placeholder: "What are the limits and safety guidelines?" },
      { key: "success_metrics", label: "10. Success Metrics", placeholder: "How to measure coaching success?" }
    ];

  return (
    <ProtectedRoute>
      <AppLayout>
        <div className="container mx-auto p-6 max-w-7xl">
          {/* Header */}
          <div className="mb-8">
            {showRestartNotice && (
              <Alert className="mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Server restart required!</strong> Your API keys have been saved, but you need to restart the Next.js server for changes to take effect.
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-2"
                    onClick={() => setShowRestartNotice(false)}
                  >
                    Dismiss
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                    <Brain className="w-6 h-6 text-brand-primary" />
                  </div>
                  AI Workspace
                </h1>
                <p className="text-muted-foreground">
                  Manage and configure all AI services, coaching agents, and integrations
                </p>
              </div>
              <div className="flex items-center gap-2">
                {hasUnsavedChanges && (
                  <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Unsaved Changes
                  </Badge>
                )}
                <Button onClick={handleSaveConfiguration} disabled={saving || !hasUnsavedChanges}>
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Configuration
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="noem" className="flex items-center gap-2">
                <Bot className="w-4 h-4" />
                Noem AI
              </TabsTrigger>
              <TabsTrigger value="openai" className="flex items-center gap-2">
                <Brain className="w-4 h-4" />
                OpenAI
              </TabsTrigger>
              <TabsTrigger value="agents" className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Agents
              </TabsTrigger>
              <TabsTrigger value="webhooks" className="flex items-center gap-2">
                <Webhook className="w-4 h-4" />
                Webhooks
              </TabsTrigger>
              <TabsTrigger value="testing" className="flex items-center gap-2">
                <TestTube className="w-4 h-4" />
                Testing
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Bot className="w-5 h-5 text-brand-primary" />
                      Noem AI
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Status</span>
                        {config.noemApiKey && agentValidation.valid ? (
                          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Configured
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            <XCircle className="w-3 h-3 mr-1" />
                            Not Configured
                          </Badge>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setActiveTab("noem")}
                      >
                        Configure Noem
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="w-5 h-5 text-blue-500" />
                      OpenAI
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Status</span>
                        {config.openaiApiKey && config.openaiApiKey !== "sk-your-actual-openai-api-key-here" ? (
                          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Configured
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            <XCircle className="w-3 h-3 mr-1" />
                            Not Configured
                          </Badge>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setActiveTab("openai")}
                      >
                        Configure OpenAI
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Webhook className="w-5 h-5 text-purple-500" />
                      Webhooks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Endpoints</span>
                        <Badge variant="outline">2 Active</Badge>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => router.push("/admin/webhooks")}
                      >
                        Manage Webhooks
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Common AI management tasks</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="justify-start h-auto p-4"
                    onClick={() => router.push("/ai-coach")}
                  >
                    <MessageSquare className="w-5 h-5 mr-3" />
                    <div className="text-left">
                      <div className="font-semibold">Test AI Coach</div>
                      <div className="text-xs text-muted-foreground">Chat with your configured AI</div>
                    </div>
                  </Button>

                  <Button
                    variant="outline"
                    className="justify-start h-auto p-4"
                    onClick={() => setActiveTab("testing")}
                  >
                    <TestTube className="w-5 h-5 mr-3" />
                    <div className="text-left">
                      <div className="font-semibold">Run Diagnostics</div>
                      <div className="text-xs text-muted-foreground">Test all AI connections</div>
                    </div>
                  </Button>

                  <Button
                    variant="outline"
                    className="justify-start h-auto p-4"
                    onClick={() => router.push("/admin/webhook-logs")}
                  >
                    <History className="w-5 h-5 mr-3" />
                    <div className="text-left">
                      <div className="font-semibold">View Logs</div>
                      <div className="text-xs text-muted-foreground">Check webhook execution history</div>
                    </div>
                  </Button>

                  <Button
                    variant="outline"
                    className="justify-start h-auto p-4"
                    onClick={() => router.push("/admin/noem-diagnostics")}
                  >
                    <Code className="w-5 h-5 mr-3" />
                    <div className="text-left">
                      <div className="font-semibold">Advanced Diagnostics</div>
                      <div className="text-xs text-muted-foreground">Detailed troubleshooting tools</div>
                    </div>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Active AI Provider</CardTitle>
                  <CardDescription>Which AI service is currently being used</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {config.provider === "noem" && <Bot className="w-8 h-8 text-brand-primary" />}
                      {config.provider === "openai" && <Brain className="w-8 h-8 text-blue-500" />}
                      {config.provider === "hybrid" && <Sparkles className="w-8 h-8 text-purple-500" />}
                      <div>
                        <div className="font-semibold text-lg">
                          {config.provider === "noem" && "Noem AI (Coaching Specialist)"}
                          {config.provider === "openai" && "OpenAI GPT-4"}
                          {config.provider === "hybrid" && "Hybrid Mode (Smart Fallback)"}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {config.provider === "hybrid" && "Tries Noem first, falls back to OpenAI"}
                          {config.provider === "noem" && "Using Noem AI exclusively"}
                          {config.provider === "openai" && "Using OpenAI exclusively"}
                        </p>
                      </div>
                    </div>
                    <Select
                      value={config.provider}
                      onValueChange={(value) => setConfig({ ...config, provider: value as any })}
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hybrid">Hybrid (Recommended)</SelectItem>
                        <SelectItem value="noem">Noem Only</SelectItem>
                        <SelectItem value="openai">OpenAI Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Noem AI Tab */}
            <TabsContent value="noem" className="space-y-6">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important:</strong> Changes to API keys require updating the .env.local file and restarting the server.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle>Noem AI Configuration</CardTitle>
                  <CardDescription>Configure your Noem AI coaching agent</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <div className="flex gap-2">
                      <Input
                        type="password"
                        value={config.noemApiKey}
                        onChange={(e) => setConfig({ ...config, noemApiKey: e.target.value })}
                        placeholder="Enter Noem API key"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(config.noemApiKey, "noem-key")}
                      >
                        {copiedItem === "noem-key" ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Current: {config.noemApiKey ? `...${config.noemApiKey.slice(-6)}` : "Not set"}
                    </p>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>Agent ID (Bot ID)</Label>
                    <div className="flex gap-2">
                      <Input
                        value={config.noemAgentId}
                        onChange={(e) => setConfig({ ...config, noemAgentId: e.target.value })}
                        placeholder="e.g., agent_abc123xyz"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(config.noemAgentId, "agent-id")}
                      >
                        {copiedItem === "agent-id" ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      {agentValidation.valid ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <span className="text-sm">{agentValidation.message}</span>
                    </div>
                  </div>

                  {!agentValidation.valid && config.noemAgentId && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <strong>⚠️ Invalid Agent ID Format</strong>
                        <p className="mt-2">Your Agent ID should be an alphanumeric string like <code className="bg-destructive/10 px-1 rounded">agent_abc123xyz</code>, not a human-readable name.</p>
                        <div className="mt-3">
                          <p className="font-semibold">To find your correct Agent ID:</p>
                          <ol className="list-decimal ml-4 mt-2 space-y-1 text-sm">
                            <li>Go to <a href="https://app.noem.ai" target="_blank" rel="noopener" className="underline">app.noem.ai</a></li>
                            <li>Navigate to your agent</li>
                            <li>Look for "Agent ID" or "Bot ID" field</li>
                            <li>Copy the alphanumeric string (NOT the agent name)</li>
                          </ol>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  <Separator />

                  <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div>
                      <h4 className="font-semibold">Native Widget Integration</h4>
                      <p className="text-sm text-muted-foreground">JavaScript widget is automatically initialized in AppLayout</p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => router.push("/admin/noem-diagnostics")}
                    >
                      View Details
                    </Button>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => window.open("https://app.noem.ai", "_blank")}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open Noem Dashboard
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => testAIProvider("noem")}
                      disabled={testing || !agentValidation.valid}
                    >
                      {testing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <TestTube className="w-4 h-4 mr-2" />
                          Test Connection
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* OpenAI Tab */}
            <TabsContent value="openai" className="space-y-6">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important:</strong> Changes to API keys require updating the .env.local file and restarting the server.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle>OpenAI Configuration</CardTitle>
                  <CardDescription>Configure OpenAI GPT models and custom prompts</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <div className="flex gap-2">
                      <Input
                        type="password"
                        value={config.openaiApiKey}
                        onChange={(e) => setConfig({ ...config, openaiApiKey: e.target.value })}
                        placeholder="sk-..."
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(config.openaiApiKey, "openai-key")}
                      >
                        {copiedItem === "openai-key" ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    {config.openaiApiKey === "sk-your-actual-openai-api-key-here" && (
                      <p className="text-xs text-yellow-600">⚠️ Please replace with your actual OpenAI API key</p>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>Model</Label>
                    <Select
                      value={config.openaiModel}
                      onValueChange={(value) => setConfig({ ...config, openaiModel: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gpt-5.1">GPT-5.1 (Latest Release)</SelectItem>
                        <SelectItem value="gpt-4o">GPT-4o (Optimized - Recommended)</SelectItem>
                        <SelectItem value="gpt-4o-mini">GPT-4o Mini (Faster & Cheaper)</SelectItem>
                        <SelectItem value="gpt-4-turbo-preview">GPT-4 Turbo (Previous Gen)</SelectItem>
                        <SelectItem value="gpt-4">GPT-4 (Classic)</SelectItem>
                        <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (Budget)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      GPT-5.1 is the latest model with enhanced capabilities for conversation and reasoning
                    </p>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>Temperature: {config.temperature}</Label>
                    <Input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={config.temperature}
                      onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Lower = more focused and deterministic, Higher = more creative and varied
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Max Tokens: {config.maxTokens}</Label>
                    <Input
                      type="range"
                      min="100"
                      max="4000"
                      step="100"
                      value={config.maxTokens}
                      onChange={(e) => setConfig({ ...config, maxTokens: parseInt(e.target.value) })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Maximum length of AI responses (higher = longer but more expensive)
                    </p>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>Custom System Prompt (Optional)</Label>
                    <Textarea
                      value={config.customSystemPrompt}
                      onChange={(e) => setConfig({ ...config, customSystemPrompt: e.target.value })}
                      placeholder="Add custom instructions for the AI coach..."
                      rows={8}
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Override the default system prompt with custom instructions. Leave empty to use the default coaching prompt.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => window.open("https://platform.openai.com", "_blank")}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open OpenAI Dashboard
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => testAIProvider("openai")}
                      disabled={testing || config.openaiApiKey === "sk-your-actual-openai-api-key-here"}
                    >
                      {testing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <TestTube className="w-4 h-4 mr-2" />
                          Test Connection
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Agents Tab */}
            <TabsContent value="agents" className="space-y-6">
              {!isAdmin ? (
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Admin Access Required</strong>
                    <p className="mt-2">Agent configuration is restricted to administrators. These settings control the AI coaching experience for ALL users.</p>
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Alert>
                    <Users className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Admin-Controlled Agent Instructions</strong>
                      <p className="mt-2">The instructions you configure here will be used by the AI coach for <strong>ALL customers</strong>. Regular users cannot override these settings.</p>
                    </AlertDescription>
                  </Alert>

                  {/* NEW: TWL AI Master Coach Section */}
                  <Card className="border-2 border-brand-primary/20 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Sparkles className="w-6 h-6 text-brand-primary" />
                        TWL AI Master Coach
                      </CardTitle>
                      <CardDescription>
                        Configure the primary AI coaching agent that serves all users by default (not tied to any specific pillar)
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Alert className="bg-blue-500/10 border-blue-500/20">
                        <Brain className="h-4 w-4 text-blue-600" />
                        <AlertDescription>
                          <strong>This is your main TWL AI Coach</strong>
                          <p className="mt-2">This agent handles general coaching, welcome messages, and non-pillar-specific conversations. Configure the 10-section framework below to define how this master coach should interact with all users.</p>
                        </AlertDescription>
                      </Alert>

                      <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                        <h4 className="font-semibold text-sm">What This Controls:</h4>
                        <ul className="list-disc ml-4 space-y-1 text-sm text-muted-foreground">
                          <li>Default AI Coach behavior in <code className="bg-muted px-1 rounded">/ai-coach</code></li>
                          <li>General coaching conversations (not pillar-specific)</li>
                          <li>Welcome messages and onboarding interactions</li>
                          <li>Fallback behavior when pillar agents aren't configured</li>
                        </ul>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={() => setShowMasterAgentConfig(!showMasterAgentConfig)}
                        >
                          <Settings className="w-4 h-4 mr-2" />
                          {showMasterAgentConfig ? "Hide Configuration" : "Configure Master Coach"}
                        </Button>
                        <Button
                          variant="default"
                          className="flex-1"
                          onClick={() => router.push("/ai-coach")}
                        >
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Test Master Coach
                        </Button>
                      </div>

                      {showMasterAgentConfig && (
                        <div className="mt-4 space-y-4 p-4 border rounded-lg bg-background">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold">Master Coach Instructions</h3>
                            <Badge variant={Object.values(masterAgentSections).filter(v => v.trim()).length > 0 ? "default" : "outline"}>
                              {Object.values(masterAgentSections).filter(v => v.trim()).length}/10 sections configured
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {sectionFramework.map(({ key, label, placeholder }) => (
                              <div key={key} className="space-y-2">
                                <Label>{label}</Label>
                                <Textarea
                                  rows={6}
                                  value={masterAgentSections[key] || ""}
                                  onChange={(e) => setMasterAgentSections({ ...masterAgentSections, [key]: e.target.value })}
                                  placeholder={placeholder}
                                  className="text-sm"
                                />
                              </div>
                            ))}
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between">
                            <div className="text-sm text-muted-foreground">
                              These instructions apply to ALL users for general coaching conversations.
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setShowMasterAgentConfig(false);
                                  loadMasterAgent(); // Reset to saved values
                                }}
                              >
                                Cancel
                              </Button>
                              <Button 
                                onClick={handleSaveMasterAgent}
                                disabled={savingMasterAgent}
                              >
                                {savingMasterAgent ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Saving...
                                  </>
                                ) : (
                                  <>
                                    <Save className="w-4 h-4 mr-2" />
                                    Save Master Coach
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Separator className="my-8" />

                  {/* Pillar-Specific Agents Section */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold mb-1">Pillar-Specific AI Coaches</h3>
                      <p className="text-sm text-muted-foreground">Configure specialized coaching agents for each transformation pillar</p>
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Bot className="w-5 h-5" />
                          Pillar Agent Configuration
                        </CardTitle>
                        <CardDescription>
                          Configure AI coaching instructions for each pillar using the 10-section framework
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="space-y-2">
                          <Label>Select Pillar</Label>
                          <Select 
                            value={selectedAgent?.pillar_id || ""} 
                            onValueChange={handleSelectAgent}
                            disabled={loadingAgents}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a pillar to configure" />
                            </SelectTrigger>
                            <SelectContent>
                              {pillars.map(p => (
                                <SelectItem key={p.id} value={p.id}>
                                  {p.name}
                                  {agents.find(a => a.pillar_id === p.id) && (
                                    <Badge className="ml-2 bg-green-500/10 text-green-600 border-green-500/20">
                                      Configured
                                    </Badge>
                                  )}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground">
                            {selectedAgent 
                              ? `Editing: ${pillars.find(p => p.id === selectedAgent.pillar_id)?.name} Coach`
                              : "Select a pillar to view or create agent instructions"
                            }
                          </p>
                        </div>

                        {selectedAgent && (
                          <>
                            <Separator />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {sectionFramework.map(({ key, label, placeholder }) => (
                                <div key={key} className="space-y-2">
                                  <Label>{label}</Label>
                                  <Textarea
                                    rows={6}
                                    value={agentSections[key] || ""}
                                    onChange={(e) => setAgentSections({ ...agentSections, [key]: e.target.value })}
                                    placeholder={placeholder}
                                    className="text-sm"
                                  />
                                </div>
                              ))}
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                              <div className="text-sm text-muted-foreground">
                                These instructions apply to ALL users for this pillar.
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedAgent(null);
                                    setAgentSections({});
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button 
                                  onClick={handleSaveAgent}
                                  disabled={savingAgent}
                                >
                                  {savingAgent ? (
                                    <>
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                      Saving...
                                    </>
                                  ) : (
                                    <>
                                      <Save className="w-4 h-4 mr-2" />
                                      Save Agent Configuration
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Knowledge Base Integration</CardTitle>
                        <CardDescription>Automatic grounding to TWL course content</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Alert>
                          <Brain className="h-4 w-4" />
                          <AlertDescription>
                            <strong>Smart Context Loading</strong>
                            <p className="mt-2">
                              When users ask pillar-specific questions, the AI automatically loads relevant lessons from your published courses to provide accurate, grounded answers.
                            </p>
                          </AlertDescription>
                        </Alert>
                        
                        <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                          <h4 className="font-semibold text-sm">How It Works:</h4>
                          <ol className="list-decimal ml-4 space-y-1 text-sm text-muted-foreground">
                            <li>User asks a question in AI Coach</li>
                            <li>System detects if it's pillar-specific or general coaching</li>
                            <li>Loads relevant lessons from published courses</li>
                            <li>AI answers using course content + agent instructions</li>
                            <li>Automatically cites sources (Module → Lesson)</li>
                          </ol>
                        </div>

                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => router.push("/admin/course-builder")}
                        >
                          <Code className="w-4 h-4 mr-2" />
                          Manage Course Content
                        </Button>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Agent Status Overview</CardTitle>
                        <CardDescription>View all configured agents, duplicate configurations, and delete old versions</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {pillars.map(pillar => {
                            const agent = agents.find(a => a.pillar_id === pillar.id);
                            const sectionCount = agent?.sections.filter((s:any) => s.section_content && s.section_content.trim() !== '').length || 0;
                            
                            return (
                              <div key={pillar.id} className="flex items-center justify-between p-3 border rounded-lg">
                                <div className="flex items-center gap-3">
                                  <Bot className="w-5 h-5 text-muted-foreground" />
                                  <div>
                                    <div className="font-semibold">{pillar.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {agent ? `${sectionCount}/10 sections configured` : "Not configured"}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {agent ? (
                                    <>
                                      <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Active
                                      </Badge>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDuplicateAgent(agent)}
                                        title="Duplicate this agent to another pillar"
                                      >
                                        <Copy className="w-3 h-3 mr-1" />
                                        Duplicate
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDeleteAgent(agent)}
                                        title="Delete this agent configuration"
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                      >
                                        <Trash2 className="w-3 h-3 mr-1" />
                                        Delete
                                      </Button>
                                    </>
                                  ) : (
                                    <Badge variant="outline">
                                      Not Configured
                                    </Badge>
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      handleSelectAgent(pillar.id);
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                  >
                                    {agent ? "Edit" : "Configure"}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </>
              )}
            </TabsContent>

            {/* Webhooks Tab */}
            <TabsContent value="webhooks" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Webhook Management</CardTitle>
                  <CardDescription>Configure webhooks for AI agent integrations</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 border rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">Noem Callback</h4>
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Active</Badge>
                      </div>
                      <code className="text-xs bg-muted px-2 py-1 rounded block">
                        /api/webhooks/noem-callback
                      </code>
                      <p className="text-xs text-muted-foreground">
                        Receives general Noem agent events
                      </p>
                    </div>

                    <div className="p-4 border rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">Module Completion</h4>
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Active</Badge>
                      </div>
                      <code className="text-xs bg-muted px-2 py-1 rounded block">
                        /api/webhooks/noem-module-complete
                      </code>
                      <p className="text-xs text-muted-foreground">
                        Tracks user completion of modules
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <h4 className="font-semibold">Webhook Configuration Guide</h4>
                    <ol className="list-decimal ml-4 space-y-2 text-sm">
                      <li>Go to your Noem dashboard webhook settings</li>
                      <li>Add your production URL: <code className="bg-muted px-1 rounded">https://your-domain.com</code></li>
                      <li>Configure webhook secret in environment variables</li>
                      <li>Test webhooks using the diagnostics page</li>
                    </ol>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => router.push("/admin/webhooks")}
                    >
                      Manage Custom Webhooks
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => router.push("/admin/webhook-logs")}
                    >
                      <History className="w-4 h-4 mr-2" />
                      View Logs
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Testing Tab */}
            <TabsContent value="testing" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>AI Connection Testing</CardTitle>
                  <CardDescription>Test your AI provider connections</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button
                      variant="outline"
                      className="h-auto p-6"
                      onClick={() => testAIProvider("noem")}
                      disabled={testing || !agentValidation.valid}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Bot className="w-8 h-8 text-brand-primary" />
                        <div className="font-semibold">Test Noem AI</div>
                        <div className="text-xs text-muted-foreground">Send test message to Noem</div>
                      </div>
                    </Button>

                    <Button
                      variant="outline"
                      className="h-auto p-6"
                      onClick={() => testAIProvider("openai")}
                      disabled={testing || config.openaiApiKey === "sk-your-actual-openai-api-key-here"}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Brain className="w-8 h-8 text-blue-500" />
                        <div className="font-semibold">Test OpenAI</div>
                        <div className="text-xs text-muted-foreground">Send test message to OpenAI</div>
                      </div>
                    </Button>
                  </div>

                  {testResult && (
                    <>
                      <Separator />
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          {testResult.success ? (
                            <>
                              <CheckCircle className="w-5 h-5 text-green-500" />
                              <span className="font-semibold text-green-600">Test Passed ✓</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-5 h-5 text-red-500" />
                              <span className="font-semibold text-red-600">Test Failed ✗</span>
                            </>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-sm">
                          <div className="p-3 bg-muted rounded">
                            <div className="text-muted-foreground mb-1">Provider</div>
                            <div className="font-semibold capitalize">{testResult.provider}</div>
                          </div>
                          <div className="p-3 bg-muted rounded">
                            <div className="text-muted-foreground mb-1">Status Code</div>
                            <Badge variant={testResult.status === 200 ? "default" : "destructive"}>
                              {testResult.status}
                            </Badge>
                          </div>
                          <div className="p-3 bg-muted rounded">
                            <div className="text-muted-foreground mb-1">Response Time</div>
                            <div className="font-mono font-semibold">{testResult.responseTime}</div>
                          </div>
                        </div>

                        {testResult.response && (
                          <div className="space-y-2">
                            <Label>Response</Label>
                            <pre className="p-3 bg-muted rounded text-xs overflow-auto max-h-64">
                              {JSON.stringify(testResult.response, null, 2)}
                            </pre>
                          </div>
                        )}

                        {testResult.error && (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{testResult.error}</AlertDescription>
                          </Alert>
                        )}
                      </div>
                    </>
                  )}

                  <Separator />

                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => router.push("/admin/noem-diagnostics")}
                  >
                    <Code className="w-4 h-4 mr-2" />
                    Advanced Diagnostics & Troubleshooting
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Deployment Check</CardTitle>
                  <CardDescription>Verify Noem/OpenAI configuration and webhook security</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    onClick={async () => {
                      setVerifyLoading(true);
                      setVerifyResult(null);
                      try {
                        const resp = await fetch("/api/admin/ai-verify");
                        const json = await resp.json();
                        setVerifyResult(json);
                      } catch (e) {
                        setVerifyResult({ ok: false, checks: [{ name: "client", status: "fail", detail: "Request failed" }], timestamp: new Date().toISOString() } as any);
                      } finally {
                        setVerifyLoading(false);
                      }
                    }}
                    disabled={verifyLoading}
                  >
                    {verifyLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Running...</> : "Run Deployment Checks"}
                  </Button>

                  {verifyResult && (
                    <div className="space-y-2">
                      <div className={`text-sm font-medium ${verifyResult.ok ? "text-green-600" : "text-yellow-700"}`}>
                        {verifyResult.ok ? "All critical checks passed" : "Some checks need attention"}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {verifyResult.checks.map((c, i) => (
                          <div key={i} className="p-2 rounded border bg-background">
                            <div className="flex items-center justify-between">
                              <span className="text-sm">{c.name}</span>
                              <span className={`text-xs px-2 py-0.5 rounded ${
                                c.status === "pass" ? "bg-green-500/10 text-green-600" :
                                c.status === "warn" ? "bg-yellow-500/10 text-yellow-700" :
                                "bg-red-500/10 text-red-600"
                              }`}>
                                {c.status.toUpperCase()}
                              </span>
                            </div>
                            {c.detail && <div className="text-xs text-muted-foreground mt-1">{c.detail}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* NEW: Duplicate Agent Dialog */}
          <Dialog open={showDuplicateDialog} onOpenChange={setShowDuplicateDialog}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Duplicate Agent Configuration</DialogTitle>
                <DialogDescription>
                  Copy the configuration from "{pillars.find(p => p.id === duplicateSourceAgent?.pillar_id)?.name}" to another pillar
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <Alert>
                  <Bot className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Source Agent:</strong> {pillars.find(p => p.id === duplicateSourceAgent?.pillar_id)?.name} Coach
                    <div className="mt-2 text-xs text-muted-foreground">
                      All 10 instruction sections will be copied to the target pillar for customization.
                    </div>
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label>Duplicate to Pillar:</Label>
                  <Select
                    value={duplicateTargetPillarId}
                    onValueChange={setDuplicateTargetPillarId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select target pillar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {pillars
                        .filter(p => p.id !== duplicateSourceAgent?.pillar_id)
                        .map(pillar => {
                          const hasAgent = agents.find(a => a.pillar_id === pillar.id);
                          return (
                            <SelectItem key={pillar.id} value={pillar.id}>
                              <div className="flex items-center justify-between w-full">
                                <span>{pillar.name}</span>
                                {hasAgent && (
                                  <Badge variant="outline" className="ml-2 text-xs">
                                    Will Overwrite
                                  </Badge>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    The agent will be copied and you can customize it before saving
                  </p>
                </div>

                {duplicateTargetPillarId && agents.find(a => a.pillar_id === duplicateTargetPillarId) && (
                  <Alert className="bg-yellow-500/10 border-yellow-500/20">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-yellow-700">
                      <strong>Warning:</strong> The selected pillar already has an agent configured. Continuing will replace it with this duplicated configuration.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDuplicateDialog(false);
                    setDuplicateTargetPillarId("");
                  }}
                  disabled={duplicating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmDuplication}
                  disabled={!duplicateTargetPillarId || duplicating}
                >
                  {duplicating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Duplicating...
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Duplicate & Edit
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* NEW: Delete Agent Confirmation Dialog */}
          <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Delete Agent Configuration</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete this agent configuration?
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Warning: This action cannot be undone!</strong>
                    <div className="mt-2">
                      You are about to delete the agent configuration for:
                      <div className="font-semibold mt-1">
                        {pillars.find(p => p.id === agentToDelete?.pillar_id)?.name} Coach
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>

                <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                  <h4 className="font-semibold text-sm">What will be deleted:</h4>
                  <ul className="list-disc ml-4 space-y-1 text-sm text-muted-foreground">
                    <li>All 10 instruction sections for this agent</li>
                    <li>Agent configuration and settings</li>
                    <li>The pillar will return to "Not Configured" status</li>
                  </ul>
                </div>

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>After deletion:</strong> Users will receive general TWL coaching for this pillar until you configure a new agent.
                  </AlertDescription>
                </Alert>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setAgentToDelete(null);
                  }}
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Agent
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </AppLayout>
    </ProtectedRoute>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { backupService, type BackupMetadata } from "@/services/backupService";
import { supabase } from "@/integrations/supabase/client";
import { Cloud, Download, Upload, RefreshCw, ShieldCheck, Link2, Trash2, Loader2, Lock } from "lucide-react";
import { SupabaseCloudSection } from "@/components/backup/SupabaseCloudSection";
import { DropboxSection } from "@/components/backup/DropboxSection";
import { OneDriveSection } from "@/components/backup/OneDriveSection";

export function BackupRecoveryPanel() {
  const { user } = useUniversalAuth();
  const { toast } = useToast();

  const [passphrase, setPassphrase] = useState<string>("");

  const [isBackingUpLocal, setIsBackingUpLocal] = useState(false);
  const [isRestoringLocal, setIsRestoringLocal] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);

  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isCloudBackingUp, setIsCloudBackingUp] = useState(false);
  const [isListingCloud, setIsListingCloud] = useState(false);
  const [cloudBackups, setCloudBackups] = useState<BackupMetadata[]>([]);
  const [isRestoringCloudId, setIsRestoringCloudId] = useState<string | null>(null);
  const [isDeletingCloudId, setIsDeletingCloudId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const connectedToDrive = useMemo(() => !!googleToken, [googleToken]);

  // Prevent hydration errors from date rendering
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchToken = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const session: any = data?.session || null;
        const token: string | null = session?.provider_token ?? null;
        if (mounted) {
          setGoogleToken(token || null);
        }
      } catch {
        // ignore
      }
    };
    fetchToken();
    return () => {
      mounted = false;
    };
  }, []);

  const handleDownloadLocalBackup = async () => {
    if (!user) {
      toast({ title: "Not signed in", description: "Please log in to create a backup.", variant: "destructive" });
      return;
    }
    if (!passphrase || passphrase.trim().length === 0) {
      toast({ title: "Passphrase required", description: "Enter a passphrase to encrypt your backup.", variant: "destructive" });
      return;
    }
    setIsBackingUpLocal(true);
    try {
      const result = await backupService.exportBackupFile(passphrase || undefined);
      if (result.error || !result.blob) {
        toast({ title: "Backup failed", description: result.error || "Failed to generate backup.", variant: "destructive" });
        return;
      }
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.fileName || `TWL_Backup_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "Backup ready", description: `Downloaded ${result.itemCount} items (${Math.ceil(result.size / 1024)} KB)` });
    } catch (e: any) {
      toast({ title: "Backup failed", description: e?.message || "Unexpected error during backup.", variant: "destructive" });
    } finally {
      setIsBackingUpLocal(false);
    }
  };

  const handleRestoreLocal = async () => {
    if (!restoreFile) {
      toast({ title: "No file selected", description: "Choose a backup .json or .enc file to restore.", variant: "destructive" });
      return;
    }
    setIsRestoringLocal(true);
    try {
      const { success, error } = await backupService.restoreFromFile(restoreFile, passphrase || undefined);
      if (!success) {
        toast({ title: "Restore failed", description: error || "Could not restore from the selected file.", variant: "destructive" });
        return;
      }
      toast({ title: "Restore complete", description: "Your data has been merged safely." });
    } catch (e: any) {
      toast({ title: "Restore failed", description: e?.message || "Unexpected error during restore.", variant: "destructive" });
    } finally {
      setIsRestoringLocal(false);
    }
  };

  const handleConnectDrive = async () => {
    setIsConnectingDrive(true);
    try {
      const { error } = await backupService.authenticateGoogleDrive();
      if (error) {
        toast({ title: "Google Drive", description: error, variant: "destructive" });
      } else {
        toast({ title: "Google Drive", description: "Continue the Google authorization flow..." });
      }
    } finally {
      setIsConnectingDrive(false);
    }
  };

  const refreshCloudBackups = async () => {
    if (!googleToken) {
      toast({ title: "Connect Google Drive", description: "Authorize Google Drive first to list backups.", variant: "destructive" });
      return;
    }
    setIsListingCloud(true);
    try {
      const { backups, error } = await backupService.listBackupsGoogle(googleToken);
      if (error) {
        toast({ title: "List failed", description: error, variant: "destructive" });
        return;
      }
      setCloudBackups(backups);
    } catch (e: any) {
      toast({ title: "List failed", description: e?.message || "Could not list backups.", variant: "destructive" });
    } finally {
      setIsListingCloud(false);
    }
  };

  const handleCreateCloudBackup = async () => {
    if (!googleToken) {
      toast({ title: "Connect Google Drive", description: "Authorize Google Drive first.", variant: "destructive" });
      return;
    }
    if (!passphrase || passphrase.trim().length === 0) {
      toast({ title: "Passphrase required", description: "Enter a passphrase to encrypt your backup.", variant: "destructive" });
      return;
    }
    setIsCloudBackingUp(true);
    try {
      const { metadata, error } = await backupService.createBackupGoogle(googleToken, passphrase || undefined);
      if (error || !metadata) {
        toast({ title: "Cloud backup failed", description: error || "Could not create cloud backup.", variant: "destructive" });
        return;
      }
      toast({ title: "Cloud backup created", description: `Items: ${metadata.itemCount}` });
      await refreshCloudBackups();
    } catch (e: any) {
      toast({ title: "Cloud backup failed", description: e?.message || "Unexpected error.", variant: "destructive" });
    } finally {
      setIsCloudBackingUp(false);
    }
  };

  const handleRestoreCloud = async (id: string) => {
    if (!googleToken) return;
    setIsRestoringCloudId(id);
    try {
      const { success, error } = await backupService.restoreBackupGoogle(googleToken, id, passphrase || undefined);
      if (!success) {
        toast({ title: "Restore failed", description: error || "Could not restore cloud backup.", variant: "destructive" });
        return;
      }
      toast({ title: "Restore complete", description: "Your cloud backup has been restored." });
    } catch (e: any) {
      toast({ title: "Restore failed", description: e?.message || "Unexpected error.", variant: "destructive" });
    } finally {
      setIsRestoringCloudId(null);
    }
  };

  const handleDeleteCloud = async (id: string) => {
    if (!googleToken) return;
    setIsDeletingCloudId(id);
    try {
      const { error } = await backupService.deleteBackupGoogle(googleToken, id);
      if (error) {
        toast({ title: "Delete failed", description: error, variant: "destructive" });
        return;
      }
      toast({ title: "Backup deleted", description: "The backup has been removed from Google Drive." });
      setCloudBackups((prev) => prev.filter((b) => b.id !== id));
    } catch (e: any) {
      toast({ title: "Delete failed", description: e?.message || "Unexpected error.", variant: "destructive" });
    } finally {
      setIsDeletingCloudId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-2 border-brand-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-primary" />
            Backup & Recovery
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertTitle>Non-destructive restore</AlertTitle>
            <AlertDescription>
              Restores will merge data where possible and will not delete your existing content.
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Lock className="w-4 h-4" />
              Required encryption passphrase
            </Label>
            <Input
              type="password"
              placeholder="Enter a passphrase to encrypt backups and decrypt restores"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              All backups require a passphrase. We never store it. Keep it safe — you’ll need it to restore encrypted backups.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <Download className="w-4 h-4" />
                Local Backup
              </h4>
              <p className="text-sm text-muted-foreground">
                Download a JSON file containing your profile, journals, goals, progress, habits, and vision board data.
              </p>
              <Button onClick={handleDownloadLocalBackup} disabled={isBackingUpLocal} className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
                {isBackingUpLocal ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {isBackingUpLocal ? "Preparing..." : "Download Backup"}
              </Button>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Local Restore
              </h4>
              <p className="text-sm text-muted-foreground">
                Select a previously downloaded backup file to restore your data.
              </p>
              <div className="flex gap-2">
                <Input type="file" accept="application/json" onChange={(e) => setRestoreFile(e.target.files?.[0] || null)} />
                <Button onClick={handleRestoreLocal} disabled={isRestoringLocal} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {isRestoringLocal ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  {isRestoringLocal ? "Restoring..." : "Restore"}
                </Button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border space-y-3">
            <h4 className="font-semibold text-foreground flex items-center gap-2">
              <Cloud className="w-4 h-4" />
              Google Drive (Optional)
            </h4>
            {!connectedToDrive ? (
              <div className="flex items-center gap-3">
                <Button onClick={handleConnectDrive} disabled={isConnectingDrive} variant="outline" className="gap-2">
                  {isConnectingDrive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                  {isConnectingDrive ? "Connecting..." : "Connect Google Drive"}
                </Button>
                <p className="text-xs text-muted-foreground">You will be asked to authorize access to store your backups in Drive.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={handleCreateCloudBackup} disabled={isCloudBackingUp} className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
                    {isCloudBackingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                    {isCloudBackingUp ? "Backing up..." : "Create Cloud Backup"}
                  </Button>
                  <Button onClick={refreshCloudBackups} disabled={isListingCloud} variant="outline">
                    {isListingCloud ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    {isListingCloud ? "Refreshing..." : "Refresh List"}
                  </Button>
                </div>

                <div className="space-y-2">
                  {cloudBackups.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No cloud backups found yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {cloudBackups.map((b) => (
                        <div key={b.id} className="flex items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <p className="text-sm font-medium text-foreground">{mounted ? new Date(b.timestamp).toLocaleString() : "Loading..."}</p>
                            <p className="text-xs text-muted-foreground">
                              Size: {b.size ? `${Math.ceil(b.size / 1024)} KB` : "Unknown"} • Items: {b.itemCount ?? 0} {b.encrypted ? "• Encrypted" : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button size="sm" onClick={() => handleRestoreCloud(b.id)} disabled={isRestoringCloudId === b.id} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                              {isRestoringCloudId === b.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                              Restore
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDeleteCloud(b.id)} disabled={isDeletingCloudId === b.id} className="gap-1">
                              {isDeletingCloudId === b.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border space-y-3">
            <SupabaseCloudSection passphrase={passphrase || undefined} />
          </div>

          <div className="pt-4 border-t border-border space-y-3">
            <DropboxSection passphrase={passphrase || undefined} />
          </div>

          <div className="pt-4 border-t border-border space-y-3">
            <OneDriveSection passphrase={passphrase || undefined} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

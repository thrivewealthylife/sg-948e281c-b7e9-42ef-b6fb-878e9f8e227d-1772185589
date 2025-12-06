import { useState } from "react";
import { backupService, type BackupMetadata } from "@/services/backupService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Cloud, Loader2, RefreshCw, Trash2, Link2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  passphrase?: string;
}

export function OneDriveSection({ passphrase }: Props) {
  const { toast } = useToast();
  const [token, setToken] = useState<string>("");
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isListing, setIsListing] = useState(false);
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Prevent hydration errors from date rendering
  useState(() => {
    setMounted(true);
  });

  const refresh = async () => {
    if (!token) {
      toast({ title: "OneDrive", description: "Paste your Microsoft Graph access token first.", variant: "destructive" });
      return;
    }
    setIsListing(true);
    try {
      const { backups, error } = await backupService.listBackupsOneDrive(token);
      if (error) {
        toast({ title: "OneDrive", description: error, variant: "destructive" });
      } else {
        setBackups(backups);
      }
    } finally {
      setIsListing(false);
    }
  };

  const createBackup = async () => {
    if (!token) {
      toast({ title: "OneDrive", description: "Paste your Microsoft Graph access token first.", variant: "destructive" });
      return;
    }
    if (!passphrase || passphrase.trim().length === 0) {
      toast({ title: "Passphrase required", description: "Enter a passphrase to encrypt your backup.", variant: "destructive" });
      return;
    }
    setIsBackingUp(true);
    try {
      const { metadata, error } = await backupService.createBackupOneDrive(token, passphrase);
      if (error || !metadata) {
        toast({ title: "OneDrive", description: error || "Failed to create backup", variant: "destructive" });
      } else {
        toast({ title: "Backup created", description: `Saved ${metadata.name}` });
        refresh();
      }
    } finally {
      setIsBackingUp(false);
    }
  };

  const restore = async (itemId: string) => {
    if (!token) return;
    setRestoringId(itemId);
    try {
      const { success, error } = await backupService.restoreBackupOneDrive(token, itemId, passphrase);
      if (!success) {
        toast({ title: "OneDrive Restore", description: error || "Failed to restore", variant: "destructive" });
      } else {
        toast({ title: "Restore complete", description: "Backup restored successfully" });
      }
    } finally {
      setRestoringId(null);
    }
  };

  const remove = async (itemId: string) => {
    if (!token) return;
    setDeletingId(itemId);
    try {
      const { error } = await backupService.deleteBackupOneDrive(token, itemId);
      if (error) {
        toast({ title: "OneDrive", description: error, variant: "destructive" });
      } else {
        toast({ title: "Deleted", description: "Backup deleted" });
        setBackups((prev) => prev.filter((b) => b.id !== itemId));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-foreground flex items-center gap-2">
        <Cloud className="w-4 h-4" />
        OneDrive
      </h4>
      <div className="flex gap-2">
        <Input type="password" placeholder="Paste Microsoft Graph access token" value={token} onChange={(e) => setToken(e.target.value)} />
        <Button variant="outline" onClick={refresh} disabled={isListing}>
          {isListing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
          {isListing ? "Checking..." : "Connect"}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={createBackup} disabled={isBackingUp || !token} className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
          {isBackingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
          {isBackingUp ? "Backing up..." : "Create Cloud Backup"}
        </Button>
        <Button onClick={refresh} disabled={isListing || !token} variant="outline">
          {isListing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {isListing ? "Refreshing..." : "Refresh List"}
        </Button>
      </div>
      <div className="space-y-2">
        {backups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No OneDrive backups listed yet.</p>
        ) : (
          <div className="space-y-2">
            {backups.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">{b.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {mounted ? new Date(b.timestamp).toLocaleString() : "Loading..."} • {b.encrypted ? "Encrypted" : "Plain"} • {b.size ? `${Math.ceil(b.size / 1024)} KB` : "Unknown"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => restore(b.id)} disabled={restoringId === b.id} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                    {restoringId === b.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Restore
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => remove(b.id)} disabled={deletingId === b.id} className="gap-1">
                    {deletingId === b.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Note: For production OAuth with Microsoft, we can add a full OAuth flow. For now, use a Microsoft Graph access token.
      </p>
    </div>
  );
}

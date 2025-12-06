import { useEffect, useState } from "react";
import { backupService, type BackupMetadata } from "@/services/backupService";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Cloud, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  passphrase?: string;
}

export function SupabaseCloudSection({ passphrase }: Props) {
  const { toast } = useToast();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isListing, setIsListing] = useState(false);
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Prevent hydration errors from date rendering
  useEffect(() => {
    setMounted(true);
  }, []);

  const refresh = async () => {
    setIsListing(true);
    try {
      const { backups, error } = await backupService.listBackupsSupabase();
      if (error) {
        toast({ title: "Supabase", description: error, variant: "destructive" });
      } else {
        setBackups(backups);
      }
    } finally {
      setIsListing(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const createBackup = async () => {
    if (!passphrase || passphrase.trim().length === 0) {
      toast({ title: "Passphrase required", description: "Enter a passphrase to encrypt your backup.", variant: "destructive" });
      return;
    }
    setIsBackingUp(true);
    try {
      const { metadata, error } = await backupService.createBackupSupabase(passphrase);
      if (error || !metadata) {
        toast({ title: "Supabase", description: error || "Failed to create backup", variant: "destructive" });
      } else {
        toast({ title: "Backup created", description: `Stored ${Math.ceil(metadata.size / 1024)} KB` });
        refresh();
      }
    } finally {
      setIsBackingUp(false);
    }
  };

  const restore = async (idOrPath: string) => {
    setRestoringId(idOrPath);
    try {
      const { success, error } = await backupService.restoreBackupSupabase(idOrPath, passphrase);
      if (!success) {
        toast({ title: "Restore", description: error || "Failed to restore backup", variant: "destructive" });
      } else {
        toast({ title: "Restore complete", description: "Backup restored successfully" });
      }
    } finally {
      setRestoringId(null);
    }
  };

  const remove = async (idOrPath: string) => {
    setDeletingId(idOrPath);
    try {
      const { error } = await backupService.deleteBackupSupabase(idOrPath);
      if (error) {
        toast({ title: "Delete", description: error, variant: "destructive" });
      } else {
        toast({ title: "Deleted", description: "Backup deleted" });
        setBackups((prev) => prev.filter((b) => b.id !== idOrPath && b.path !== idOrPath));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-foreground flex items-center gap-2">
        <Cloud className="w-4 h-4" />
        Supabase Cloud
      </h4>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={createBackup} disabled={isBackingUp} className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white">
          {isBackingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
          {isBackingUp ? "Backing up..." : "Create Cloud Backup"}
        </Button>
        <Button onClick={refresh} disabled={isListing} variant="outline">
          {isListing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {isListing ? "Refreshing..." : "Refresh List"}
        </Button>
      </div>
      <div className="space-y-2">
        {backups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No Supabase backups found yet.</p>
        ) : (
          <div className="space-y-2">
            {backups.map((b) => {
              const id = b.path || b.id;
              return (
                <div key={id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">{b.name || id}</p>
                    <p className="text-xs text-muted-foreground">
                      {mounted ? new Date(b.timestamp).toLocaleString() : "Loading..."} • {b.provider} • {b.encrypted ? "Encrypted" : "Plain"} • {b.size ? `${Math.ceil(b.size / 1024)} KB` : "Unknown"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => restore(id)} disabled={restoringId === id} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      {restoringId === id ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      Restore
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => remove(id)} disabled={deletingId === id} className="gap-1">
                      {deletingId === id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

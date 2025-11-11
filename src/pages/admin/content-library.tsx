import { useEffect } from "react";
import { useRouter } from "next/router";
import { AppLayout } from "@/components/AppLayout";
import { Loader2 } from "lucide-react";

export default function ContentLibraryAdminPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin?tab=content");
  }, [router]);

  return (
    <AppLayout>
      <div className="flex flex-col items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary mb-4" />
        <p className="text-muted-foreground">Redirecting to Admin Dashboard...</p>
      </div>
    </AppLayout>
  );
}

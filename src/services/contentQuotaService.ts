import { supabase } from "@/integrations/supabase/client";

type QuotaTable =
  | "meditation_library"
  | "affirmation_library"
  | "quick_fix_library"
  | "visualization_library"
  | "gratitude_library"
  | "shorts_library";

const QUOTA_TABLES: readonly QuotaTable[] = [
  "meditation_library",
  "affirmation_library",
  "quick_fix_library",
  "visualization_library",
  "gratitude_library",
  "shorts_library",
] as const;

function getSinceISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

async function countSince<T extends QuotaTable>(table: T, sinceISO: string): Promise<number> {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true })
    .gte("created_at", sinceISO);
  if (error) throw error;
  return count || 0;
}

export const contentQuotaService = {
  async getUploadsCountSince(sinceISO: string): Promise<number> {
    const counts = await Promise.all(QUOTA_TABLES.map((t) => countSince(t, sinceISO)));
    return counts.reduce((sum, n) => sum + (n || 0), 0);
  },

  async getUploadsCountThisWeek(): Promise<number> {
    const since = getSinceISO(7);
    return this.getUploadsCountSince(since);
  }
};
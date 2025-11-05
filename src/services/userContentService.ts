
import { supabase } from "@/integrations/supabase/client";

// Journal Entries
export interface JournalEntry {
  id: string;
  user_id: string;
  content: string;
  date: string;
  mood?: string;
  created_at: string;
}

export const journalEntryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("journal_entries")
      .select("*")
      .order("date", { ascending: false });
    if (error) throw error;
    return data as JournalEntry[];
  },
  async create(entry: Omit<JournalEntry, "id" | "created_at" | "user_id">) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
    const { data, error } = await supabase
      .from("journal_entries")
      .insert([{ ...entry, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data as JournalEntry;
  },
  async delete(id: string) {
    const { error } = await supabase.from("journal_entries").delete().eq("id", id);
    if (error) throw error;
    return true;
  },
};

// Vision Board Items
export interface VisionItem {
  id: string;
  user_id: string;
  type: "image" | "text";
  content: string;
  position: { x: number; y: number };
  created_at: string;
}

export const visionBoardService = {
  async getAll() {
    const { data, error } = await supabase
      .from("vision_board_items")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data as VisionItem[];
  },
  async create(item: Omit<VisionItem, "id" | "created_at" | "user_id">) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
    const { data, error } = await supabase
      .from("vision_board_items")
      .insert([{ ...item, user_id: user.id }])
      .select()
      .single();
    if (error) throw error;
    return data as VisionItem;
  },
  async delete(id: string) {
    const { error } = await supabase.from("vision_board_items").delete().eq("id", id);
    if (error) throw error;
    return true;
  },
};

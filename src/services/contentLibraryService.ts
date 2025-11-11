import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Meditation Library
export interface MeditationItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: string;
  audio_url?: string;
  image_url?: string;
  has_audio?: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export const meditationLibraryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("id, title, description, duration, category, audio_url, image_url, has_audio, is_active, display_order, created_at")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    return data as MeditationItem[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("id, title, description, duration, category, audio_url, image_url, has_audio, is_active, display_order, created_at")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data as MeditationItem;
  },

  async create(item: Omit<MeditationItem, "id" | "created_at">) {
    const { data, error } = await supabase
      .from("meditation_library")
      .insert([item])
      .select()
      .single();
    
    if (error) throw error;
    return data as MeditationItem;
  },

  async update(id: string, updates: Partial<MeditationItem>) {
    const { data, error } = await supabase
      .from("meditation_library")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    
    if (error) throw error;
    return data as MeditationItem;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("meditation_library")
      .delete()
      .eq("id", id);
    
    if (error) throw error;
    return true;
  }
};

// Affirmation Library
type AffirmationLibraryRow = Database["public"]["Tables"]["affirmation_library"]["Row"];
type AffirmationLibraryInsert = Database["public"]["Tables"]["affirmation_library"]["Insert"];
type AffirmationLibraryUpdate = Database["public"]["Tables"]["affirmation_library"]["Update"];

// Using a type alias is cleaner than an empty interface and resolves the linting error.
export type AffirmationItem = AffirmationLibraryRow;

export const affirmationLibraryService = {
  async getAll(): Promise<AffirmationItem[]> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, content, category, audio_url, image_url, has_audio, is_active, display_order, created_at")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    return (data as AffirmationItem[]) || [];
  },

  async getById(id: string): Promise<AffirmationItem> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, content, category, audio_url, image_url, has_audio, is_active, display_order, created_at")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data as AffirmationItem;
  },

  async create(item: AffirmationLibraryInsert): Promise<AffirmationItem> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .insert([item])
      .select()
      .single();
    
    if (error) throw error;
    return data as AffirmationItem;
  },

  async update(id: string, updates: AffirmationLibraryUpdate): Promise<AffirmationItem> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    
    if (error) throw error;
    return data as AffirmationItem;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("affirmation_library")
      .delete()
      .eq("id", id);
    
    if (error) throw error;
    return true;
  }
};

// Quick Fix Library
export interface QuickFixItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: string;
  icon_name?: string;
  color_gradient?: string;
  image_url?: string;
  content_type?: string;
  content_data?: any;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export const quickFixLibraryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("quick_fix_library")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    return data as QuickFixItem[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from("quick_fix_library")
      .select("*")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data as QuickFixItem;
  },

  async create(item: Omit<QuickFixItem, "id" | "created_at">) {
    const { data, error } = await supabase
      .from("quick_fix_library")
      .insert([item])
      .select()
      .single();
    
    if (error) throw error;
    return data as QuickFixItem;
  },

  async update(id: string, updates: Partial<QuickFixItem>) {
    const { data, error } = await supabase
      .from("quick_fix_library")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    
    if (error) throw error;
    return data as QuickFixItem;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("quick_fix_library")
      .delete()
      .eq("id", id);
    
    if (error) throw error;
    return true;
  }
};

// Visualization Library
export interface VisualizationItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: string;
  video_url?: string;
  image_url?: string;
  icon_name?: string;
  color_gradient?: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export const visualizationLibraryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("visualization_library")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    return data as VisualizationItem[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from("visualization_library")
      .select("*")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data as VisualizationItem;
  },

  async create(item: Omit<VisualizationItem, "id" | "created_at">) {
    const { data, error } = await supabase
      .from("visualization_library")
      .insert([item])
      .select()
      .single();
    
    if (error) throw error;
    return data as VisualizationItem;
  },

  async update(id: string, updates: Partial<VisualizationItem>) {
    const { data, error } = await supabase
      .from("visualization_library")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    
    if (error) throw error;
    return data as VisualizationItem;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("visualization_library")
      .delete()
      .eq("id", id);
    
    if (error) throw error;
    return true;
  }
};

// Gratitude Library
export interface GratitudeItem {
  id: string;
  prompt: string;
  category: string;
  image_url?: string;
  audio_url?: string;
  has_audio?: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export const gratitudeLibraryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("gratitude_library")
      .select("id, prompt, category, image_url, audio_url, has_audio, is_active, display_order, created_at")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    return data as GratitudeItem[];
  },

  async create(item: Omit<GratitudeItem, "id" | "created_at">) {
    const { data, error } = await supabase
      .from("gratitude_library")
      .insert([item])
      .select()
      .single();
    
    if (error) throw error;
    return data as GratitudeItem;
  },

  async update(id: string, updates: Partial<GratitudeItem>) {
    const { data, error } = await supabase
      .from("gratitude_library")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    
    if (error) throw error;
    return data as GratitudeItem;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("gratitude_library")
      .delete()
      .eq("id", id);
    
    if (error) throw error;
    return true;
  }
};

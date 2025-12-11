import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Meditation Library
export interface MeditationItem {
  id: string;
  title: string;
  description: string;
  category: string;
  duration: string;
  audio_url: string;
  image_url: string | null;
  author?: string | null;
  tags?: string[] | null;
  created_at: string;
  pillar_id?: string | null;
  has_audio?: boolean;
  transcript?: string | null;
  translations?: any | null;
  metadata?: any;
}

export const meditationLibraryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    
    // DIAGNOSTIC: Log audio URLs to verify they're being loaded
    const withAudio = data?.filter(item => item.audio_url) || [];
    console.log(`📚 Meditation Library: ${data?.length || 0} total, ${withAudio.length} with audio`);
    if (withAudio.length > 0) {
      console.log('📚 Sample audio URLs:', withAudio.slice(0, 2).map(m => ({ 
        title: m.title, 
        audio_url: m.audio_url 
      })));
    }
    
    return data as MeditationItem[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from("meditation_library")
      .select("*")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    
    console.log(`📚 Fetched meditation ${id} from DB:`, {
      title: data.title,
      audio_url: data.audio_url,
      has_audio: data.has_audio
    });
    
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
    // CRITICAL: Filter out undefined values, but keep null and empty strings
    // This allows us to explicitly set audio_url to empty string if needed
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );
    
    console.log(`=== BEFORE DATABASE UPDATE ===`);
    console.log(`Updating meditation ${id}:`, cleanedUpdates);
    console.log(`Audio URL in payload:`, cleanedUpdates.audio_url);
    console.log(`has_audio in payload:`, cleanedUpdates.has_audio);
    
    const { data, error } = await supabase
      .from("meditation_library")
      .update({ ...cleanedUpdates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    
    if (error) {
      console.error('=== DATABASE UPDATE ERROR ===', error);
      throw error;
    }
    
    console.log(`=== AFTER DATABASE UPDATE ===`);
    console.log(`Updated meditation result:`, {
      id: data.id,
      title: data.title,
      audio_url: data.audio_url,
      has_audio: data.has_audio
    });
    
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

export type AffirmationItem = AffirmationLibraryRow;

export const affirmationLibraryService = {
  async getAll(): Promise<AffirmationItem[]> {
    const { data, error } = await supabase
      .from("affirmation_library")
      .select("id, title, content, category, audio_url, image_url, has_audio, is_active, display_order, created_at")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    
    // DIAGNOSTIC: Log audio URLs to verify they're being loaded
    const withAudio = data?.filter(item => item.audio_url) || [];
    console.log(`📚 Affirmation Library: ${data?.length || 0} total, ${withAudio.length} with audio`);
    if (withAudio.length > 0) {
      console.log('📚 Sample audio URLs:', withAudio.slice(0, 2).map(m => ({ 
        title: m.title, 
        audio_url: m.audio_url 
      })));
    }
    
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
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );
    
    console.log(`Updating affirmation ${id}:`, cleanedUpdates);
    
    const { data, error } = await supabase
      .from("affirmation_library")
      .update({ ...cleanedUpdates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, title, content, category, audio_url, image_url, has_audio, is_active, display_order, created_at")
      .single();
    
    if (error) {
      console.error('Affirmation update error:', error);
      throw error;
    }
    
    console.log(`Updated affirmation result:`, data);
    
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
  category: string;
  duration: string;
  audio_url?: string;
  video_url?: string;
  image_url: string | null;
  author?: string | null;
  tags?: string[] | null;
  created_at: string;
  pillar_id?: string | null;
  icon_name?: string | null;
  color_gradient?: string | null;
  transcript?: string | null;
  translations?: any | null;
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
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );
    
    console.log(`Updating visualization ${id}:`, cleanedUpdates);
    
    const { data, error } = await supabase
      .from("visualization_library")
      .update({ ...cleanedUpdates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    
    if (error) {
      console.error('Visualization update error:', error);
      throw error;
    }
    
    console.log(`Updated visualization result:`, data);
    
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
  has_audio: boolean;
  audio_url: string | null;
  image_url: string | null;
  created_at: string;
  pillar_id?: string | null;
  description?: string | null;
  transcript?: string | null;
  translations?: any | null;
}

export const gratitudeLibraryService = {
  async getAll() {
    const { data, error } = await supabase
      .from("gratitude_library")
      .select("id, prompt, category, image_url, audio_url, has_audio, is_active, display_order, created_at, description, transcript, translations")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    
    if (error) throw error;
    
    // DIAGNOSTIC: Log audio URLs to verify they're being loaded
    const withAudio = data?.filter(item => item.audio_url) || [];
    console.log(`📚 Gratitude Library: ${data?.length || 0} total, ${withAudio.length} with audio`);
    if (withAudio.length > 0) {
      console.log('📚 Sample audio URLs:', withAudio.slice(0, 2).map(g => ({ 
        prompt: g.prompt, 
        audio_url: g.audio_url 
      })));
    }
    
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
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );
    
    console.log(`Updating gratitude prompt ${id}:`, cleanedUpdates);
    
    const { data, error } = await supabase
      .from("gratitude_library")
      .update({ ...cleanedUpdates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, prompt, category, image_url, audio_url, has_audio, is_active, display_order, created_at, description, transcript, translations")
      .single();
    
    if (error) {
      console.error('Gratitude update error:', error);
      throw error;
    }
    
    console.log(`Updated gratitude prompt result:`, data);
    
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

// Shorts Library
export interface ShortItem {
  id: string;
  type: "video" | "message" | "affirmation";
  title?: string | null;
  message?: string | null;
  author?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  duration?: string | null;
  category?: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export const shortsLibraryService = {
  async getAll(): Promise<ShortItem[]> {
    const { data, error } = await supabase
      .from("shorts_library")
      .select("id, type, title, message, author, image_url, video_url, duration, category, is_active, display_order, created_at")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) throw error;

    // DIAGNOSTIC: Log audio URLs to verify they're being loaded
    const withAudio = data?.filter(item => item.video_url) || [];
    console.log(`📚 Shorts Library: ${data?.length || 0} total, ${withAudio.length} with audio`);
    if (withAudio.length > 0) {
      console.log('📚 Sample video URLs:', withAudio.slice(0, 2).map(m => ({ 
        title: m.title, 
        video_url: m.video_url 
      })));
    }

    return (data as ShortItem[]) || [];
  },

  async getById(id: string): Promise<ShortItem> {
    const { data, error } = await supabase
      .from("shorts_library")
      .select("id, type, title, message, author, image_url, video_url, duration, category, is_active, display_order, created_at")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as ShortItem;
  },

  async create(item: Omit<ShortItem, "id" | "created_at">): Promise<ShortItem> {
    const { data, error } = await supabase
      .from("shorts_library")
      .insert([item])
      .select()
      .single();

    if (error) throw error;
    return data as ShortItem;
  },

  async update(id: string, updates: Partial<ShortItem>): Promise<ShortItem> {
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );

    console.log(`Updating short ${id}:`, cleanedUpdates);

    const { data, error } = await supabase
      .from("shorts_library")
      .update({ ...cleanedUpdates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, type, title, message, author, image_url, video_url, duration, category, is_active, display_order, created_at")
      .single();

    if (error) {
      console.error('Short update error:', error);
      throw error;
    }

    console.log("Updated short result:", data);

    return data as ShortItem;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from("shorts_library")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  }
};
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type VisionBoard = Database["public"]["Tables"]["vision_boards"]["Row"];
type VisionBoardSection = Database["public"]["Tables"]["vision_board_sections"]["Row"];
type VisionBoardImage = Database["public"]["Tables"]["vision_board_images"]["Row"];

export const PREDEFINED_CATEGORIES = [
  "Travel",
  "Health", 
  "Family",
  "Business",
  "Wealth",
  "Self Care"
] as const;

export const visionBoardService = {
  // ============= VISION BOARDS =============
  
  /**
   * Get or create user's main vision board
   */
  async getOrCreateVisionBoard(userId: string): Promise<VisionBoard | null> {
    try {
      // Try to get existing board
      const { data: existingBoard, error: fetchError } = await supabase
        .from("vision_boards")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (fetchError) {
        console.error("[VisionBoard] Error fetching board:", fetchError);
        return null;
      }

      if (existingBoard) {
        return existingBoard;
      }

      // Create new board if doesn't exist
      const { data: newBoard, error: createError } = await supabase
        .from("vision_boards")
        .insert({
          user_id: userId,
          title: "My Vision Board",
          description: "Visualize your dreams and manifest your reality"
        })
        .select()
        .single();

      if (createError) {
        console.error("[VisionBoard] Error creating board:", createError);
        return null;
      }

      return newBoard;
    } catch (error) {
      console.error("[VisionBoard] Unexpected error:", error);
      return null;
    }
  },

  /**
   * Update vision board details
   */
  async updateVisionBoard(
    boardId: string,
    updates: { title?: string; description?: string }
  ): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("vision_boards")
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq("id", boardId);

      if (error) {
        console.error("[VisionBoard] Error updating board:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to update vision board" };
    }
  },

  // ============= SECTIONS =============

  /**
   * Get all sections for a vision board
   */
  async getSections(boardId: string): Promise<VisionBoardSection[]> {
    try {
      const { data, error } = await supabase
        .from("vision_board_sections")
        .select("*")
        .eq("vision_board_id", boardId)
        .order("order_index", { ascending: true });

      if (error) {
        console.error("[VisionBoard] Error fetching sections:", error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error("[VisionBoard] Unexpected error:", error);
      return [];
    }
  },

  /**
   * Create a new section
   */
  async createSection(
    boardId: string,
    title: string,
    category?: string
  ): Promise<{ section: VisionBoardSection | null; error: string | null }> {
    try {
      // Get current max order_index
      const { data: sections } = await supabase
        .from("vision_board_sections")
        .select("order_index")
        .eq("vision_board_id", boardId)
        .order("order_index", { ascending: false })
        .limit(1);

      const nextOrderIndex = sections && sections.length > 0 ? sections[0].order_index + 1 : 0;

      const { data, error } = await supabase
        .from("vision_board_sections")
        .insert({
          vision_board_id: boardId,
          title,
          category: category || null,
          order_index: nextOrderIndex
        })
        .select()
        .single();

      if (error) {
        console.error("[VisionBoard] Error creating section:", error);
        return { section: null, error: error.message };
      }

      return { section: data, error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { section: null, error: "Failed to create section" };
    }
  },

  /**
   * Update section title
   */
  async updateSection(
    sectionId: string,
    updates: { title?: string; category?: string; order_index?: number }
  ): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("vision_board_sections")
        .update(updates)
        .eq("id", sectionId);

      if (error) {
        console.error("[VisionBoard] Error updating section:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to update section" };
    }
  },

  /**
   * Reorder sections
   */
  async reorderSections(
    sections: Array<{ id: string; order_index: number }>
  ): Promise<{ error: string | null }> {
    try {
      const updates = sections.map(({ id, order_index }) =>
        supabase
          .from("vision_board_sections")
          .update({ order_index })
          .eq("id", id)
      );

      const results = await Promise.all(updates);
      const errors = results.filter(({ error }) => error);

      if (errors.length > 0) {
        console.error("[VisionBoard] Error reordering sections:", errors);
        return { error: "Failed to reorder some sections" };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to reorder sections" };
    }
  },

  /**
   * Delete a section and all its images
   */
  async deleteSection(sectionId: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("vision_board_sections")
        .delete()
        .eq("id", sectionId);

      if (error) {
        console.error("[VisionBoard] Error deleting section:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to delete section" };
    }
  },

  // ============= IMAGES =============

  /**
   * Get all images for a section
   */
  async getImages(sectionId: string): Promise<VisionBoardImage[]> {
    try {
      const { data, error } = await supabase
        .from("vision_board_images")
        .select("*")
        .eq("section_id", sectionId)
        .order("order_index", { ascending: true });

      if (error) {
        console.error("[VisionBoard] Error fetching images:", error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error("[VisionBoard] Unexpected error:", error);
      return [];
    }
  },

  /**
   * Add image to section
   */
  async addImage(
    sectionId: string,
    imageUrl: string,
    imageSource: "device" | "pexels" | "unsplash" | "camera",
    caption?: string,
    description?: string
  ): Promise<{ image: VisionBoardImage | null; error: string | null }> {
    try {
      // Validate inputs
      if (!sectionId || !imageUrl) {
        return { image: null, error: "Section ID and image URL are required" };
      }

      // Get current max order_index
      const { data: images } = await supabase
        .from("vision_board_images")
        .select("order_index")
        .eq("section_id", sectionId)
        .order("order_index", { ascending: false })
        .limit(1);

      const nextOrderIndex = images && images.length > 0 ? images[0].order_index + 1 : 0;

      const { data, error } = await supabase
        .from("vision_board_images")
        .insert({
          section_id: sectionId,
          image_url: imageUrl,
          image_source: imageSource,
          caption: caption || null,
          description: description || null,
          order_index: nextOrderIndex
        })
        .select()
        .single();

      if (error) {
        console.error("[VisionBoard] Error adding image:", error);
        return { image: null, error: error.message };
      }

      return { image: data, error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { image: null, error: "Failed to add image" };
    }
  },

  /**
   * Update image details
   */
  async updateImage(
    imageId: string,
    updates: { caption?: string | null; description?: string | null; order_index?: number }
  ): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("vision_board_images")
        .update(updates)
        .eq("id", imageId);

      if (error) {
        console.error("[VisionBoard] Error updating image:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to update image" };
    }
  },

  /**
   * Reorder images within a section
   */
  async reorderImages(
    images: Array<{ id: string; order_index: number }>
  ): Promise<{ error: string | null }> {
    try {
      const updates = images.map(({ id, order_index }) =>
        supabase
          .from("vision_board_images")
          .update({ order_index })
          .eq("id", id)
      );

      const results = await Promise.all(updates);
      const errors = results.filter(({ error }) => error);

      if (errors.length > 0) {
        console.error("[VisionBoard] Error reordering images:", errors);
        return { error: "Failed to reorder some images" };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to reorder images" };
    }
  },

  /**
   * Delete an image
   */
  async deleteImage(imageId: string): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("vision_board_images")
        .delete()
        .eq("id", imageId);

      if (error) {
        console.error("[VisionBoard] Error deleting image:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to delete image" };
    }
  },

  /**
   * Delete multiple images at once
   */
  async deleteImages(imageIds: string[]): Promise<{ error: string | null }> {
    try {
      const { error } = await supabase
        .from("vision_board_images")
        .delete()
        .in("id", imageIds);

      if (error) {
        console.error("[VisionBoard] Error deleting images:", error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error("[VisionBoard] Unexpected error:", error);
      return { error: "Failed to delete images" };
    }
  },

  /**
   * Get all sections with their images
   */
  async getSectionsWithImages(boardId: string): Promise<
    Array<VisionBoardSection & { images: VisionBoardImage[] }>
  > {
    try {
      const { data: sections, error: sectionsError } = await supabase
        .from("vision_board_sections")
        .select(`
          *,
          vision_board_images (*)
        `)
        .eq("vision_board_id", boardId)
        .order("order_index", { ascending: true });

      if (sectionsError) {
        console.error("[VisionBoard] Error fetching sections with images:", sectionsError);
        return [];
      }

      // Transform the data to match our type
      const transformedSections = (sections || []).map((section: any) => ({
        ...section,
        images: Array.isArray(section.vision_board_images)
          ? section.vision_board_images.sort((a: any, b: any) => a.order_index - b.order_index)
          : []
      }));

      return transformedSections;
    } catch (error) {
      console.error("[VisionBoard] Unexpected error:", error);
      return [];
    }
  },

  /**
   * Get single image by ID
   */
  async getImageById(imageId: string): Promise<VisionBoardImage | null> {
    try {
      const { data, error } = await supabase
        .from("vision_board_images")
        .select("*")
        .eq("id", imageId)
        .single();

      if (error) {
        console.error("[VisionBoard] Error fetching image:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("[VisionBoard] Unexpected error:", error);
      return null;
    }
  }
};

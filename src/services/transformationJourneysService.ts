import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type TransformationJourney = Database["public"]["Tables"]["transformation_journeys"]["Row"];
type TransformationJourneyInsert = Database["public"]["Tables"]["transformation_journeys"]["Insert"];
type TransformationJourneyUpdate = Database["public"]["Tables"]["transformation_journeys"]["Update"];

export const transformationJourneysService = {
  /**
   * Get all transformation journeys
   */
  async getAll(): Promise<TransformationJourney[]> {
    const { data, error } = await supabase
      .from("transformation_journeys")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      console.error("[TransformationJourneys] Error fetching journeys:", error);
      throw error;
    }

    return data || [];
  },

  /**
   * Get active transformation journeys (for public display)
   */
  async getActive(): Promise<TransformationJourney[]> {
    const { data, error } = await supabase
      .from("transformation_journeys")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      console.error("[TransformationJourneys] Error fetching active journeys:", error);
      throw error;
    }

    return data || [];
  },

  /**
   * Get journey by ID
   */
  async getById(id: string): Promise<TransformationJourney | null> {
    const { data, error } = await supabase
      .from("transformation_journeys")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error("[TransformationJourneys] Error fetching journey:", error);
      return null;
    }

    return data;
  },

  /**
   * Get journey by system name
   */
  async getByName(name: string): Promise<TransformationJourney | null> {
    const { data, error } = await supabase
      .from("transformation_journeys")
      .select("*")
      .eq("name", name)
      .single();

    if (error) {
      console.error("[TransformationJourneys] Error fetching journey by name:", error);
      return null;
    }

    return data;
  },

  /**
   * Create a new transformation journey
   */
  async create(journey: TransformationJourneyInsert): Promise<TransformationJourney> {
    const { data, error } = await supabase
      .from("transformation_journeys")
      .insert(journey)
      .select()
      .single();

    if (error) {
      console.error("[TransformationJourneys] Error creating journey:", error);
      throw error;
    }

    return data;
  },

  /**
   * Update a transformation journey
   */
  async update(id: string, updates: TransformationJourneyUpdate): Promise<TransformationJourney> {
    const { data, error } = await supabase
      .from("transformation_journeys")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[TransformationJourneys] Error updating journey:", error);
      throw error;
    }

    return data;
  },

  /**
   * Delete a transformation journey
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("transformation_journeys")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[TransformationJourneys] Error deleting journey:", error);
      throw error;
    }
  },

  /**
   * Toggle journey active status
   */
  async toggleActive(id: string, isActive: boolean): Promise<TransformationJourney> {
    return this.update(id, { is_active: isActive });
  },

  /**
   * Reorder journeys
   */
  async reorder(journeyIds: string[]): Promise<void> {
    const updates = journeyIds.map((id, index) => 
      supabase
        .from("transformation_journeys")
        .update({ display_order: index })
        .eq("id", id)
    );

    await Promise.all(updates);
  }
};
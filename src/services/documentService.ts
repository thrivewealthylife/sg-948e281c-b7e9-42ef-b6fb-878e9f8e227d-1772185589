import { supabase } from "@/integrations/supabase/client";

export interface DocumentReference {
  id: string;
  user_id: string;
  title: string;
  content: string;
  file_name: string;
  file_type: string;
  category: string;
  created_at: string;
  updated_at: string;
}

export const documentService = {
  async saveDocument(
    title: string,
    content: string,
    fileName: string,
    fileType: string,
    category: string = "reference"
  ): Promise<DocumentReference> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { data, error } = await supabase
      .from("document_references")
      .insert({
        user_id: user.id,
        title,
        content,
        file_name: fileName,
        file_type: fileType,
        category
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getDocuments(category?: string): Promise<DocumentReference[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    let query = supabase
      .from("document_references")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async getDocument(id: string): Promise<DocumentReference> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { data, error } = await supabase
      .from("document_references")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error) throw error;
    return data;
  },

  async updateDocument(
    id: string,
    updates: Partial<Pick<DocumentReference, "title" | "content" | "category">>
  ): Promise<DocumentReference> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { data, error } = await supabase
      .from("document_references")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteDocument(id: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { error } = await supabase
      .from("document_references")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw error;
  }
};

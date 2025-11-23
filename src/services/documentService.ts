import { supabase } from "@/integrations/supabase/client";

export interface DocumentReference {
  id: string;
  user_id: string;
  title: string;
  content: string;
  file_name: string;
  file_type: string;
  category: string;
  folder?: string;
  storage_path?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Get MIME type based on file extension
 */
function getMimeType(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase();
  
  const mimeTypes: Record<string, string> = {
    // Text documents
    "txt": "text/plain",
    "md": "text/plain",  // Changed from "text/markdown" - Supabase Storage may reject text/markdown
    "rtf": "application/rtf",
    
    // Microsoft Office
    "doc": "application/msword",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "xls": "application/vnd.ms-excel",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "ppt": "application/vnd.ms-powerpoint",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    
    // PDF
    "pdf": "application/pdf",
    
    // OpenDocument
    "odt": "application/vnd.oasis.opendocument.text",
    "ods": "application/vnd.oasis.opendocument.spreadsheet",
    "odp": "application/vnd.oasis.opendocument.presentation",
    
    // Other
    "csv": "text/csv",
    "json": "application/json",
    "xml": "application/xml"
  };
  
  return mimeTypes[extension || ""] || "application/octet-stream";
}

/**
 * Ensure the documents bucket exists in Supabase Storage
 * Simplified check that attempts to list files instead of buckets
 */
async function ensureBucketExists(): Promise<void> {
  try {
    // Instead of listing buckets (which may require admin permissions),
    // try to list files in the bucket (which only requires bucket access)
    const { data, error } = await supabase.storage
      .from("documents")
      .list("", { limit: 1 });
    
    // If we can list files (even if empty), bucket exists and we have access
    if (!error) {
      return; // Success - bucket exists and we have access
    }

    // Check for specific error types
    if (error.message?.includes("not found") || error.message?.includes("does not exist")) {
      throw new Error(
        "Storage bucket 'documents' not found. Please create it in your Supabase dashboard:\n" +
        "1. Go to Storage in your Supabase dashboard\n" +
        "2. Click 'New bucket'\n" +
        "3. Name it exactly 'documents' (lowercase)\n" +
        "4. Set it as public\n" +
        "5. Try uploading again"
      );
    }

    // Check for permission/policy errors
    if (error.message?.includes("permission") || error.message?.includes("policy") || error.message?.includes("RLS")) {
      throw new Error(
        "Storage bucket 'documents' exists but access is denied. Please add RLS policies:\n" +
        "1. Go to Storage → documents bucket → Policies\n" +
        "2. Create policies for SELECT, INSERT, UPDATE, DELETE\n" +
        "3. Use policy definition: bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text\n" +
        "4. Try uploading again"
      );
    }

    // Generic error
    console.error("Bucket verification error:", error);
    throw new Error(`Unable to access storage bucket: ${error.message}`);
    
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to verify storage bucket access");
  }
}

export const documentService = {
  /**
   * Upload a file to Supabase Storage
   */
  async uploadToStorage(
    file: File,
    category: string = "reference",
    onProgress?: (progress: number) => void
  ): Promise<{ path: string; url: string }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    // Ensure bucket exists before upload
    await ensureBucketExists();

    // Generate unique file path
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${user.id}/${category}/${fileName}`;

    // Determine MIME type
    const contentType = file.type || getMimeType(file.name);

    // Simulate progress for file reading
    onProgress?.(30);

    // Upload to Supabase Storage with explicit contentType
    const { data, error } = await supabase.storage
      .from("documents")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: contentType
      });

    if (error) {
      console.error("Storage upload error:", error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }

    onProgress?.(100);

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from("documents")
      .getPublicUrl(filePath);

    return {
      path: data.path,
      url: publicUrl
    };
  },

  /**
   * Save document reference to database
   */
  async saveDocument(
    title: string,
    content: string,
    fileName: string,
    fileType: string,
    category: string = "reference",
    storagePath?: string,
    folder?: string
  ): Promise<DocumentReference> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const documentData: any = {
      user_id: user.id,
      title,
      content,
      file_name: fileName,
      file_type: fileType,
      category,
      folder: folder || "personal"
    };

    if (storagePath) {
      documentData.storage_path = storagePath;
    }

    const { data, error } = await supabase
      .from("document_references")
      .insert(documentData)
      .select()
      .single();

    if (error) {
      console.error("Database insert error:", error);
      throw new Error(`Failed to save document reference: ${error.message}`);
    }

    return data as DocumentReference;
  },

  /**
   * Get all documents for the current user
   */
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
    return (data || []) as DocumentReference[];
  },

  /**
   * Get a single document by ID
   */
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
    return data as DocumentReference;
  },

  /**
   * Update document metadata
   */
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
    return data as DocumentReference;
  },

  /**
   * Delete document and its storage file
   */
  async deleteDocument(id: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    // Get document to find storage path
    const document = await this.getDocument(id);

    // Delete from storage if exists
    if (document.storage_path) {
      const { error: storageError } = await supabase.storage
        .from("documents")
        .remove([document.storage_path]);

      if (storageError) {
        console.error("Storage delete error:", storageError);
        // Continue with database deletion even if storage fails
      }
    }

    // Delete from database
    const { error } = await supabase
      .from("document_references")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw error;
  },

  /**
   * Download document from storage
   */
  async downloadDocument(storagePath: string): Promise<Blob> {
    const { data, error } = await supabase.storage
      .from("documents")
      .download(storagePath);

    if (error) throw error;
    return data;
  }
};

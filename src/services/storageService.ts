
import { supabase } from "@/integrations/supabase/client";

export interface UploadOptions {
  bucket: string;
  path: string;
  file: File;
  options?: {
    cacheControl?: string;
    contentType?: string;
    upsert?: boolean;
  };
}

export interface StorageBucket {
  id: string;
  name: string;
  public: boolean;
  created_at: string;
}

export const storageService = {
  /**
   * Upload a file to Supabase Storage
   */
  async uploadFile({ bucket, path, file, options }: UploadOptions): Promise<{
    data: { path: string; fullPath: string } | null;
    error: Error | null;
  }> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, options);

      if (error) {
        console.error("[Storage] Upload error:", error);
        return { data: null, error };
      }

      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);

      return {
        data: {
          path: data.path,
          fullPath: publicUrlData.publicUrl,
        },
        error: null,
      };
    } catch (e: any) {
      console.error("[Storage] Unexpected upload error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Delete a file from storage
   */
  async deleteFile(bucket: string, path: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path]);

      if (error) {
        console.error("[Storage] Delete error:", error);
        return { error };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Storage] Unexpected delete error:", e);
      return { error: e };
    }
  },

  /**
   * Get public URL for a file
   */
  getPublicUrl(bucket: string, path: string): string {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);

    return data.publicUrl;
  },

  /**
   * List files in a bucket path
   */
  async listFiles(bucket: string, path?: string): Promise<{
    data: any[] | null;
    error: Error | null;
  }> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(path);

      if (error) {
        console.error("[Storage] List error:", error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (e: any) {
      console.error("[Storage] Unexpected list error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Create a signed URL for private files
   */
  async createSignedUrl(
    bucket: string,
    path: string,
    expiresIn: number = 3600
  ): Promise<{
    data: { signedUrl: string } | null;
    error: Error | null;
  }> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, expiresIn);

      if (error) {
        console.error("[Storage] Signed URL error:", error);
        return { data: null, error };
      }

      return { data: { signedUrl: data.signedUrl }, error: null };
    } catch (e: any) {
      console.error("[Storage] Unexpected signed URL error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Download a file from storage
   */
  async downloadFile(bucket: string, path: string): Promise<{
    data: Blob | null;
    error: Error | null;
  }> {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(path);

      if (error) {
        console.error("[Storage] Download error:", error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (e: any) {
      console.error("[Storage] Unexpected download error:", e);
      return { data: null, error: e };
    }
  },

  /**
   * Move/rename a file
   */
  async moveFile(
    bucket: string,
    fromPath: string,
    toPath: string
  ): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .move(fromPath, toPath);

      if (error) {
        console.error("[Storage] Move error:", error);
        return { error };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Storage] Unexpected move error:", e);
      return { error: e };
    }
  },

  /**
   * Copy a file
   */
  async copyFile(
    bucket: string,
    fromPath: string,
    toPath: string
  ): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .copy(fromPath, toPath);

      if (error) {
        console.error("[Storage] Copy error:", error);
        return { error };
      }

      return { error: null };
    } catch (e: any) {
      console.error("[Storage] Unexpected copy error:", e);
      return { error: e };
    }
  },

  /**
   * BUCKET NAMES FOR THIS PROJECT
   */
  buckets: {
    USER_UPLOADS: "user-uploads",
    AVATARS: "avatars",
    DOCUMENTS: "documents",
    MEDIA: "media",
    VISION_BOARDS: "vision-boards",
  } as const,
};

import { supabase } from "@/integrations/supabase/client";

export type MediaType = "audio" | "video" | "image";
export type ContentCategory = "affirmations" | "meditations" | "visualizations" | "quick-fixes" | "gratitude-prompts";

interface UploadOptions {
  file: File;
  category: ContentCategory;
  mediaType: MediaType;
  onProgress?: (progress: number) => void;
}

interface UploadResult {
  url: string;
  path: string;
  fullPath: string;
}

export const mediaUploadService = {
  /**
   * Get allowed file types based on media type
   */
  getAllowedFileTypes(mediaType: MediaType): string {
    const types: Record<MediaType, string> = {
      audio: "audio/mpeg,audio/wav,audio/mp3,audio/m4a,audio/aac,audio/ogg",
      video: "video/mp4,video/webm,video/quicktime,video/x-m4v",
      image: "image/jpeg,image/png,image/webp,image/gif"
    };
    return types[mediaType];
  },

  /**
   * Get max file size based on media type (in bytes)
   */
  getMaxFileSize(mediaType: MediaType): number {
    const sizes: Record<MediaType, number> = {
      audio: 50 * 1024 * 1024,  // 50MB
      video: 200 * 1024 * 1024, // 200MB
      image: 10 * 1024 * 1024   // 10MB
    };
    return sizes[mediaType];
  },

  /**
   * Validate file before upload
   */
  validateFile(file: File, mediaType: MediaType): { valid: boolean; error?: string } {
    const maxSize = this.getMaxFileSize(mediaType);
    const allowedTypes = this.getAllowedFileTypes(mediaType).split(",");

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File size exceeds ${maxSize / (1024 * 1024)}MB limit`
      };
    }

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} is not supported for ${mediaType}`
      };
    }

    return { valid: true };
  },

  /**
   * Generate unique filename with timestamp
   */
  generateFileName(originalName: string): string {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const extension = originalName.split(".").pop();
    const nameWithoutExt = originalName.replace(/\.[^/.]+$/, "");
    const cleanName = nameWithoutExt.replace(/[^a-z0-9]/gi, "_").toLowerCase();
    return `${cleanName}_${timestamp}_${randomStr}.${extension}`;
  },

  /**
   * Upload media file to Supabase Storage
   */
  async uploadMedia({
    file,
    category,
    mediaType,
    onProgress
  }: UploadOptions): Promise<UploadResult> {
    // Validate file
    const validation = this.validateFile(file, mediaType);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Generate unique filename
    const fileName = this.generateFileName(file.name);
    const filePath = `${category}/${mediaType}/${fileName}`;

    // Use existing bucket name
    const bucketName = "content-media";
    
    try {
      // FIXED: Check if bucket exists first
      const { data: buckets } = await supabase.storage.listBuckets();
      const bucketExists = buckets?.some(b => b.name === bucketName);

      if (!bucketExists) {
        // FIXED: Create bucket with reasonable size limits for free tier
        const { error: createError } = await supabase.storage.createBucket(bucketName, {
          public: true,
          fileSizeLimit: 52428800, // FIXED: Reduced to 50MB (safe for most tiers)
          allowedMimeTypes: [
            "audio/mpeg",
            "audio/wav", 
            "audio/mp3",
            "audio/m4a",
            "video/mp4",
            "video/webm",
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
          ]
        });

        // FIXED: Better error handling
        if (createError) {
          console.warn("Bucket creation warning:", createError.message);
          // Don't throw - bucket might already exist, continue with upload
        }
      }
    } catch (error) {
      console.warn("Bucket setup warning:", error);
      // FIXED: Continue anyway - bucket might already exist
    }

    // Upload file
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (error) {
      // FIXED: More specific error messages
      if (error.message.includes("already exists")) {
        throw new Error("A file with this name already exists. Please try again with a different file.");
      }
      throw new Error(`Upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    if (!urlData?.publicUrl) {
      throw new Error("Failed to get public URL");
    }

    return {
      url: urlData.publicUrl,
      path: filePath,
      fullPath: data.path
    };
  },

  /**
   * Delete media file from Supabase Storage
   */
  async deleteMedia(filePath: string): Promise<boolean> {
    const bucketName = "content-media";

    const { error } = await supabase.storage
      .from(bucketName)
      .remove([filePath]);

    if (error) {
      console.error("Delete error:", error);
      throw new Error(`Failed to delete file: ${error.message}`);
    }

    return true;
  },

  /**
   * Get public URL for existing file
   */
  getPublicUrl(filePath: string): string {
    const bucketName = "content-media";
    const { data } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return data.publicUrl;
  },

  /**
   * List files in a category folder
   */
  async listFiles(category: ContentCategory, mediaType: MediaType): Promise<any[]> {
    const bucketName = "content-media";
    const folderPath = `${category}/${mediaType}`;

    const { data, error } = await supabase.storage
      .from(bucketName)
      .list(folderPath);

    if (error) {
      console.error("List error:", error);
      return [];
    }

    return data || [];
  }
};

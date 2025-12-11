import { supabase } from "@/integrations/supabase/client";
import imageCompression from "browser-image-compression";

export type MediaType = "audio" | "video" | "image";
export type ContentCategory = 
  | "meditations"
  | "affirmations"
  | "visualizations"
  | "quick-fixes"
  | "gratitude-prompts"
  | "shorts"
  | "categories"
  | "pillars"
  | "journeys";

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
  originalSize?: number;
  compressedSize?: number;
}

// Image optimization configuration
const IMAGE_OPTIMIZATION_CONFIG = {
  maxSizeMB: 1,           // Max file size after compression
  maxWidthOrHeight: 1920, // Max dimension (width or height)
  useWebWorker: true,
  fileType: "image/webp", // Convert all images to WebP
  initialQuality: 0.85,   // Starting quality (85%)
};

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
      audio: 25 * 1024 * 1024,  // 25MB (safe for all tiers)
      video: 50 * 1024 * 1024,  // 50MB (safe for most tiers)
      image: 5 * 1024 * 1024    // 5MB (safe for all tiers)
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
   * Optimize image before upload
   * - Resize to max 1920px
   * - Convert to WebP format
   * - Compress to &lt;1MB
   * - Maintain aspect ratio
   */
  async optimizeImage(file: File): Promise<File> {
    console.log("[MediaUpload] Original image:", {
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + "MB",
      type: file.type
    });

    try {
      const optimizedFile = await imageCompression(file, IMAGE_OPTIMIZATION_CONFIG);
      
      console.log("[MediaUpload] Optimized image:", {
        name: optimizedFile.name,
        size: (optimizedFile.size / 1024 / 1024).toFixed(2) + "MB",
        type: optimizedFile.type,
        reduction: ((1 - optimizedFile.size / file.size) * 100).toFixed(1) + "%"
      });

      return optimizedFile;
    } catch (error) {
      console.error("[MediaUpload] Image optimization failed:", error);
      // Fallback: return original file if optimization fails
      return file;
    }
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

    const originalSize = file.size;
    let fileToUpload: File = file;
    if (mediaType === "image") {
      fileToUpload = await this.optimizeImage(file);
    }
    const compressedSize = fileToUpload.size;

    // Generate unique filename
    const fileName = this.generateFileName(fileToUpload.name);
    const filePath = `${category}/${mediaType}/${fileName}`;
    const bucketName = "content-media";

    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, fileToUpload, {
        cacheControl: "3600",
        upsert: false
      });

    if (error) {
      if (error.message.includes("Bucket not found")) {
        throw new Error(
          "Storage bucket 'content-media' not found. Please create it in your Supabase dashboard."
        );
      }
      throw new Error(`Upload failed: ${error.message}`);
    }

    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    if (!urlData?.publicUrl) {
      throw new Error("Failed to get public URL");
    }

    if (typeof onProgress === "function") {
      onProgress(100);
    }

    return {
      url: urlData.publicUrl,
      path: filePath,
      fullPath: data.path,
      originalSize: mediaType === "image" ? originalSize : undefined,
      compressedSize: mediaType === "image" ? compressedSize : undefined,
    };
  },

  /**
   * Delete media file from Supabase Storage
   */
  async deleteMedia(filePath: string): Promise<boolean> {
    const bucketName = "content-media";
    const { error } = await supabase.storage.from(bucketName).remove([filePath]);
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
    const { data } = supabase.storage.from(bucketName).getPublicUrl(filePath);
    return data.publicUrl;
  },

  /**
   * List files in a category folder
   */
  async listFiles(category: ContentCategory, mediaType: MediaType): Promise<any[]> {
    const bucketName = "content-media";
    const folderPath = `${category}/${mediaType}`;
    const { data, error } = await supabase.storage.from(bucketName).list(folderPath);
    if (error) {
      console.error("List error:", error);
      return [];
    }
    return data || [];
  }
};

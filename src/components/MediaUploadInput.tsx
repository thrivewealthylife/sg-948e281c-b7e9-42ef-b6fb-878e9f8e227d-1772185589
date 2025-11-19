import { useState, useRef, ChangeEvent, DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  X,
  File,
  Music,
  Video,
  Image as ImageIcon,
  Check,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  mediaUploadService,
  MediaType,
  ContentCategory
} from "@/services/mediaUploadService";
import { useToast } from "@/hooks/use-toast";
import React from "react";

const MAX_FILE_SIZES = {
  image: 5 * 1024 * 1024,   // 5MB for images
  audio: 50 * 1024 * 1024,  // 50MB for audio
  video: 100 * 1024 * 1024, // 100MB for video
};

const ALLOWED_FILE_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/ogg'],
  video: ['video/mp4', 'video/webm', 'video/ogg'],
};

function validateFile(file: File, type: 'image' | 'audio' | 'video'): { valid: boolean; error?: string } {
  // Check file size
  if (file.size > MAX_FILE_SIZES[type]) {
    const maxSizeMB = (MAX_FILE_SIZES[type] / 1024 / 1024).toFixed(0);
    return {
      valid: false,
      error: `File too large. Maximum size: ${maxSizeMB}MB. Your file: ${(file.size / 1024 / 1024).toFixed(1)}MB`,
    };
  }
  
  // Check file type
  if (!ALLOWED_FILE_TYPES[type].includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${ALLOWED_FILE_TYPES[type].join(', ')}`,
    };
  }
  
  // Check file name for security (no path traversal)
  if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
    return {
      valid: false,
      error: 'Invalid file name. Please rename your file.',
    };
  }
  
  return { valid: true };
}

interface MediaUploadInputProps {
  mediaType: MediaType;
  category: ContentCategory;
  currentUrl?: string;
  onUploadComplete: (url: string, path: string) => void;
  onRemove?: () => void;
  label?: string;
  description?: string;
  className?: string;
}

export function MediaUploadInput({
  mediaType,
  category,
  currentUrl,
  onUploadComplete,
  onRemove,
  label,
  description,
  className
}: MediaUploadInputProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl || null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationStats, setOptimizationStats] = useState<{
    originalSize: number;
    optimizedSize: number;
    reduction: number;
  } | null>(null);

  const getIcon = () => {
    switch (mediaType) {
      case "audio":
        return <Music className="w-8 h-8" />;
      case "video":
        return <Video className="w-8 h-8" />;
      case "image":
        return <ImageIcon className="w-8 h-8" />;
      default:
        return <File className="w-8 h-8" />;
    }
  };

  const getAcceptedTypes = () => {
    return mediaUploadService.getAllowedFileTypes(mediaType);
  };

  const getMaxSizeMB = () => {
    const bytes = mediaUploadService.getMaxFileSize(mediaType);
    return bytes / (1024 * 1024);
  };

  const handleFileSelect = (file: File) => {
    const validation = mediaUploadService.validateFile(file, mediaType);
    
    if (!validation.valid) {
      toast({
        title: "Invalid file",
        description: validation.error,
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    setOptimizationStats(null); // Reset stats
    
    // Create preview URL for images
    if (mediaType === "image") {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      setUploadProgress(0);

      // Show optimization step for images
      if (mediaType === "image") {
        setIsOptimizing(true);
        setUploadProgress(10); // Start at 10% for optimization
      }

      const result = await mediaUploadService.uploadMedia({
        file: selectedFile,
        category,
        mediaType,
        onProgress: (progress) => {
          // Reserve 10-100% for actual upload
          const adjustedProgress = mediaType === "image" 
            ? 10 + (progress * 0.9) 
            : progress;
          setUploadProgress(adjustedProgress);
        }
      });

      // Calculate compression stats for images
      if (mediaType === "image" && result.originalSize && result.compressedSize) {
        const reduction = ((1 - result.compressedSize / result.originalSize) * 100);
        const stats = {
          originalSize: result.originalSize,
          optimizedSize: result.compressedSize,
          reduction
        };
        setOptimizationStats(stats);
        
        toast({
          title: "Upload successful!",
          description: `Image optimized and uploaded (${stats.reduction.toFixed(0)}% smaller)`
        });
      } else {
        toast({
          title: "Upload successful!",
          description: `${mediaType.charAt(0).toUpperCase() + mediaType.slice(1)} file uploaded successfully.`
        });
      }

      setPreviewUrl(result.url);
      onUploadComplete(result.url, result.path);

      setSelectedFile(null);
      setIsOptimizing(false);
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload file",
        variant: "destructive"
      });
      setIsOptimizing(false);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove?.();
  };

  const hasFile = !!previewUrl || !!selectedFile;

  return (
    <div className={cn("space-y-4", className)}>
      {label && (
        <div className="space-y-1">
          <Label>{label}</Label>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      )}

      {/* Upload Area */}
      {!hasFile && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer hover:border-primary",
            isDragging && "border-primary bg-primary/5"
          )}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="flex flex-col items-center gap-4">
            <div className="text-muted-foreground">{getIcon()}</div>
            <div className="space-y-2">
              <p className="text-sm font-medium">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-muted-foreground">
                Max file size: {getMaxSizeMB()}MB
              </p>
              <Badge variant="secondary" className="text-xs">
                {mediaType.toUpperCase()}
              </Badge>
              {mediaType === "image" && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Images are auto-optimized (resized & converted to WebP) before upload for faster loading.
                </p>
              )}
            </div>
          </div>
          <Input
            ref={fileInputRef}
            type="file"
            accept={getAcceptedTypes()}
            onChange={handleInputChange}
            className="hidden"
          />
        </div>
      )}

      {/* File Selected / Preview */}
      {hasFile && (
        <div className="border rounded-lg p-4 space-y-4">
          {/* Audio Preview */}
          {mediaType === "audio" && previewUrl && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Music className="w-4 h-4" />
                Audio File
              </div>
              <audio controls className="w-full" src={previewUrl}>
                Your browser does not support the audio element.
              </audio>
            </div>
          )}

          {/* Video Preview */}
          {mediaType === "video" && previewUrl && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Video className="w-4 h-4" />
                Video File
              </div>
              <video controls className="w-full rounded-lg" src={previewUrl}>
                Your browser does not support the video element.
              </video>
            </div>
          )}

          {/* Image Preview */}
          {mediaType === "image" && previewUrl && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ImageIcon className="w-4 h-4" />
                Image File
              </div>
              <img
                src={previewUrl}
                alt="Preview"
                className="w-full rounded-lg object-cover max-h-64"
                loading="lazy"
              />
              {/* Show optimization stats after upload */}
              {optimizationStats && (
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                    <Check className="w-4 h-4" />
                    <span className="font-medium">Optimized & Uploaded</span>
                  </div>
                  <div className="mt-2 text-xs text-green-600 dark:text-green-500 space-y-1">
                    <div className="flex justify-between">
                      <span>Original:</span>
                      <span className="font-mono">{(optimizationStats.originalSize / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Optimized:</span>
                      <span className="font-mono">{(optimizationStats.optimizedSize / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Saved:</span>
                      <span className="font-mono">{optimizationStats.reduction.toFixed(0)}% smaller</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* File Info */}
          {selectedFile && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium truncate">{selectedFile.name}</span>
                <Badge variant="secondary">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </Badge>
              </div>
            </div>
          )}

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <Progress value={uploadProgress} className="h-2" />
              <p className="text-xs text-center text-muted-foreground">
                {isOptimizing ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⚙️</span>
                    Optimizing image... {uploadProgress}%
                  </span>
                ) : (
                  <span>Uploading... {uploadProgress}%</span>
                )}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {selectedFile && !isUploading && (
              <Button
                onClick={handleUpload}
                className="flex-1 gap-2"
                disabled={isUploading}
              >
                <Upload className="w-4 h-4" />
                Upload File
              </Button>
            )}
            {previewUrl && !selectedFile && (
              <div className="flex-1 flex items-center justify-center gap-2 text-sm text-green-600">
                <Check className="w-4 h-4" />
                File uploaded
              </div>
            )}
            <Button
              variant="outline"
              onClick={handleRemove}
              disabled={isUploading}
              className="gap-2"
            >
              <X className="w-4 h-4" />
              Remove
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

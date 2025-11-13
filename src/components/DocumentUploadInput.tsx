import { useState, useRef, ChangeEvent, DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  X,
  FileText,
  File,
  Check,
  AlertCircle,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { documentService } from "@/services/documentService";

interface DocumentUploadInputProps {
  category?: string;
  folder?: string;
  onUploadComplete?: (documentId: string, fileName: string) => void;
  onRemove?: () => void;
  label?: string;
  description?: string;
  className?: string;
  acceptedTypes?: string[];
  maxSizeMB?: number;
  allowMultiple?: boolean;
}

interface FileUploadState {
  file: File;
  id: string;
  status: "pending" | "uploading" | "success" | "error";
  progress: number;
  error?: string;
  documentId?: string;
}

const DEFAULT_ACCEPTED_TYPES = [
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".md",
  ".rtf",
  ".odt"
];

const DEFAULT_MAX_SIZE_MB = 10;

export function DocumentUploadInput({
  category = "reference",
  folder = "personal",
  onUploadComplete,
  onRemove,
  label = "Upload Document",
  description = "Upload PDF, Word, or text documents for reference",
  className,
  acceptedTypes = DEFAULT_ACCEPTED_TYPES,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
  allowMultiple = true
}: DocumentUploadInputProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<FileUploadState[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    
    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `File size exceeds ${maxSizeMB}MB limit`
      };
    }

    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();
    if (!acceptedTypes.includes(fileExtension)) {
      return {
        valid: false,
        error: `File type not supported. Accepted types: ${acceptedTypes.join(", ")}`
      };
    }

    return { valid: true };
  };

  const extractTextContent = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          if (!content) {
            reject(new Error("Failed to read file content"));
            return;
          }
          resolve(content);
        } catch (error) {
          console.error("Error processing file content:", error);
          reject(new Error("Failed to process file content"));
        }
      };
      
      reader.onerror = (error) => {
        console.error("FileReader error:", error);
        reject(new Error(`Failed to read file: ${reader.error?.message || "Unknown error"}`));
      };

      // For text-based files, read as text
      if (
        file.type.includes("text") || 
        file.name.endsWith(".txt") || 
        file.name.endsWith(".md") ||
        file.name.endsWith(".rtf")
      ) {
        try {
          reader.readAsText(file);
        } catch (error) {
          console.error("Error starting file read:", error);
          reject(new Error("Failed to start reading file"));
        }
      } else {
        // For binary files (PDF, DOC), store a placeholder
        resolve(`[Binary file: ${file.name}]\nFile type: ${file.type}\nSize: ${(file.size / 1024).toFixed(2)} KB\n\nThis is a binary document. Full text extraction requires additional processing.`);
      }
    });
  };

  const handleFilesSelect = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const validFiles: FileUploadState[] = [];

    for (const file of fileArray) {
      const validation = validateFile(file);
      
      if (!validation.valid) {
        toast({
          title: "Invalid file",
          description: `${file.name}: ${validation.error}`,
          variant: "destructive"
        });
        continue;
      }

      validFiles.push({
        file,
        id: `${Date.now()}_${Math.random().toString(36).substring(7)}`,
        status: "pending",
        progress: 0
      });
    }

    if (validFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...validFiles]);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFilesSelect(files);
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

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFilesSelect(files);
    }
  };

  const uploadSingleFile = async (fileState: FileUploadState): Promise<void> => {
    const updateFileState = (updates: Partial<FileUploadState>) => {
      setSelectedFiles(prev =>
        prev.map(f => f.id === fileState.id ? { ...f, ...updates } : f)
      );
    };

    try {
      updateFileState({ status: "uploading", progress: 20 });

      // Extract text content
      const textContent = await extractTextContent(fileState.file);
      updateFileState({ progress: 40 });

      // Upload to Supabase Storage
      const storageResult = await documentService.uploadToStorage(
        fileState.file,
        category,
        (uploadProgress) => {
          updateFileState({ progress: 40 + uploadProgress * 0.4 });
        }
      );
      updateFileState({ progress: 80 });

      // Save document reference to database
      const document = await documentService.saveDocument(
        fileState.file.name,
        textContent,
        fileState.file.name,
        fileState.file.type || getMimeTypeFromExtension(fileState.file.name),
        category,
        storageResult.path,
        folder
      );

      updateFileState({
        status: "success",
        progress: 100,
        documentId: document.id
      });

      onUploadComplete?.(document.id, fileState.file.name);

    } catch (error) {
      console.error("Upload error for file:", fileState.file.name, error);
      updateFileState({
        status: "error",
        progress: 0,
        error: error instanceof Error ? error.message : "Upload failed"
      });
    }
  };

  const handleUploadAll = async () => {
    const pendingFiles = selectedFiles.filter(f => f.status === "pending");
    
    if (pendingFiles.length === 0) return;

    setIsUploading(true);

    try {
      // Upload files sequentially to avoid overwhelming the system
      for (const fileState of pendingFiles) {
        await uploadSingleFile(fileState);
      }

      const successCount = selectedFiles.filter(f => f.status === "success").length;
      const errorCount = selectedFiles.filter(f => f.status === "error").length;

      if (successCount > 0) {
        toast({
          title: "Upload complete!",
          description: `${successCount} document${successCount > 1 ? "s" : ""} uploaded successfully${errorCount > 0 ? `, ${errorCount} failed` : ""}`
        });
      }

      // Auto-clear successful uploads after 3 seconds
      setTimeout(() => {
        setSelectedFiles(prev => prev.filter(f => f.status !== "success"));
      }, 3000);

    } catch (error) {
      console.error("Bulk upload error:", error);
      toast({
        title: "Upload error",
        description: "Some files failed to upload",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setSelectedFiles(prev => prev.filter(f => f.id !== fileId));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClearAll = () => {
    setSelectedFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove?.();
  };

  const hasFiles = selectedFiles.length > 0;
  const pendingCount = selectedFiles.filter(f => f.status === "pending").length;
  const successCount = selectedFiles.filter(f => f.status === "success").length;
  const errorCount = selectedFiles.filter(f => f.status === "error").length;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-1">
        <Label>{label}</Label>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      {/* Upload Area */}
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
          <div className="text-muted-foreground">
            <FileText className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {allowMultiple 
                ? "Click to upload or drag and drop multiple files"
                : "Click to upload or drag and drop"
              }
            </p>
            <p className="text-xs text-muted-foreground">
              Max file size: {maxSizeMB}MB {allowMultiple && "per file"}
            </p>
            <div className="flex flex-wrap justify-center gap-1">
              {acceptedTypes.map((type) => (
                <Badge key={type} variant="secondary" className="text-xs">
                  {type.replace(".", "").toUpperCase()}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <Input
          ref={fileInputRef}
          type="file"
          accept={acceptedTypes.join(",")}
          onChange={handleInputChange}
          multiple={allowMultiple}
          className="hidden"
        />
      </div>

      {/* Selected Files List */}
      {hasFiles && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                {selectedFiles.length} file{selectedFiles.length > 1 ? "s" : ""} selected
              </span>
              {successCount > 0 && (
                <Badge variant="secondary" className="bg-green-500/10 text-green-600">
                  {successCount} uploaded
                </Badge>
              )}
              {errorCount > 0 && (
                <Badge variant="secondary" className="bg-red-500/10 text-red-600">
                  {errorCount} failed
                </Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              disabled={isUploading}
            >
              Clear all
            </Button>
          </div>

          {/* Files List */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {selectedFiles.map((fileState) => (
              <div
                key={fileState.id}
                className="border rounded-lg p-3 space-y-2"
              >
                {/* File Info */}
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "p-2 rounded-lg",
                    fileState.status === "success" && "bg-green-500/10 text-green-600",
                    fileState.status === "error" && "bg-red-500/10 text-red-600",
                    fileState.status === "uploading" && "bg-blue-500/10 text-blue-600",
                    fileState.status === "pending" && "bg-gray-500/10 text-gray-600"
                  )}>
                    {fileState.status === "success" && <Check className="w-4 h-4" />}
                    {fileState.status === "error" && <AlertCircle className="w-4 h-4" />}
                    {fileState.status === "uploading" && <Loader2 className="w-4 h-4 animate-spin" />}
                    {fileState.status === "pending" && <File className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {fileState.file.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">
                        {(fileState.file.size / (1024 * 1024)).toFixed(2)} MB
                      </Badge>
                      {fileState.status === "error" && fileState.error && (
                        <span className="text-xs text-red-600">
                          {fileState.error}
                        </span>
                      )}
                    </div>
                  </div>
                  {fileState.status === "pending" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveFile(fileState.id)}
                      disabled={isUploading}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                {/* Upload Progress */}
                {fileState.status === "uploading" && (
                  <div className="space-y-1">
                    <Progress value={fileState.progress} className="h-1" />
                    <p className="text-xs text-center text-muted-foreground">
                      {fileState.progress < 40 ? "Reading..." : 
                       fileState.progress < 80 ? "Uploading..." : 
                       "Saving..."}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Upload All Button */}
          {pendingCount > 0 && (
            <Button
              onClick={handleUploadAll}
              disabled={isUploading}
              className="w-full gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading {pendingCount} file{pendingCount > 1 ? "s" : ""}...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Upload {pendingCount} file{pendingCount > 1 ? "s" : ""}
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// Helper function to get MIME type from file extension
function getMimeTypeFromExtension(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase();
  
  const mimeTypes: Record<string, string> = {
    "txt": "text/plain",
    "md": "text/plain",
    "rtf": "application/rtf",
    "doc": "application/msword",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pdf": "application/pdf",
    "odt": "application/vnd.oasis.opendocument.text"
  };
  
  return mimeTypes[extension || ""] || "application/octet-stream";
}

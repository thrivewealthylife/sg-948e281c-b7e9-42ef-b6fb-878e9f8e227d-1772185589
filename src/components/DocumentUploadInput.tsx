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
  AlertCircle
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
  maxSizeMB = DEFAULT_MAX_SIZE_MB
}: DocumentUploadInputProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedDoc, setUploadedDoc] = useState<{
    id: string;
    name: string;
    size: string;
  } | null>(null);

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

  const handleFileSelect = async (file: File) => {
    const validation = validateFile(file);
    
    if (!validation.valid) {
      toast({
        title: "Invalid file",
        description: validation.error,
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    setUploadedDoc(null);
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
      setIsProcessing(true);
      setProgress(20);

      console.log("Starting upload for file:", {
        name: selectedFile.name,
        type: selectedFile.type,
        size: selectedFile.size,
        folder: folder
      });

      // Extract text content
      let textContent: string;
      try {
        textContent = await extractTextContent(selectedFile);
        console.log("Text content extracted, length:", textContent.length);
      } catch (extractError) {
        console.error("Text extraction error:", extractError);
        throw new Error(`Failed to read file content: ${extractError instanceof Error ? extractError.message : "Unknown error"}`);
      }
      setProgress(40);

      // Upload to Supabase Storage
      let storageResult;
      try {
        storageResult = await documentService.uploadToStorage(
          selectedFile,
          category,
          (uploadProgress) => {
            setProgress(40 + uploadProgress * 0.4);
          }
        );
        console.log("File uploaded to storage:", storageResult.path);
      } catch (storageError) {
        console.error("Storage upload error:", storageError);
        throw new Error(`Failed to upload to storage: ${storageError instanceof Error ? storageError.message : "Unknown error"}`);
      }
      setProgress(80);

      // Save document reference to database
      let document;
      try {
        document = await documentService.saveDocument(
          selectedFile.name,
          textContent,
          selectedFile.name,
          selectedFile.type || getMimeTypeFromExtension(selectedFile.name),
          category,
          storageResult.path,
          folder
        );
        console.log("Document reference saved:", document.id);
      } catch (dbError) {
        console.error("Database save error:", dbError);
        throw new Error(`Failed to save document reference: ${dbError instanceof Error ? dbError.message : "Unknown error"}`);
      }
      setProgress(100);

      setUploadedDoc({
        id: document.id,
        name: selectedFile.name,
        size: (selectedFile.size / (1024 * 1024)).toFixed(2) + " MB"
      });

      toast({
        title: "Document uploaded!",
        description: `${selectedFile.name} has been successfully saved`
      });

      onUploadComplete?.(document.id, selectedFile.name);

      setTimeout(() => {
        setSelectedFile(null);
        setProgress(0);
      }, 2000);

    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload document",
        variant: "destructive"
      });
      setProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setUploadedDoc(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove?.();
  };

  const hasContent = !!selectedFile || !!uploadedDoc;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-1">
        <Label>{label}</Label>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      {/* Upload Area */}
      {!hasContent && (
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
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-muted-foreground">
                Max file size: {maxSizeMB}MB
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
            className="hidden"
          />
        </div>
      )}

      {/* Document Selected/Uploaded */}
      {hasContent && (
        <div className="border rounded-lg p-4 space-y-4">
          {/* Document Info */}
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <File className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">
                {selectedFile?.name || uploadedDoc?.name}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {selectedFile 
                    ? (selectedFile.size / (1024 * 1024)).toFixed(2) + " MB"
                    : uploadedDoc?.size
                  }
                </Badge>
                {selectedFile && (
                  <span className="text-xs text-muted-foreground">
                    {selectedFile.type || "Unknown type"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Processing Progress */}
          {isProcessing && (
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-center text-muted-foreground">
                {progress < 40 ? "Reading document..." : 
                 progress < 80 ? "Uploading to storage..." : 
                 "Saving reference..."}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {selectedFile && !isProcessing && !uploadedDoc && (
              <Button
                onClick={handleUpload}
                className="flex-1 gap-2"
              >
                <Upload className="w-4 h-4" />
                Upload Document
              </Button>
            )}
            {uploadedDoc && (
              <div className="flex-1 flex items-center justify-center gap-2 text-sm text-green-600">
                <Check className="w-4 h-4" />
                Document uploaded successfully
              </div>
            )}
            <Button
              variant="outline"
              onClick={handleRemove}
              disabled={isProcessing}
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

// Helper function to get MIME type from file extension
function getMimeTypeFromExtension(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase();
  
  const mimeTypes: Record<string, string> = {
    "txt": "text/plain",
    "md": "text/plain",  // Changed from "text/markdown" - Supabase Storage may reject text/markdown
    "rtf": "application/rtf",
    "doc": "application/msword",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pdf": "application/pdf",
    "odt": "application/vnd.oasis.opendocument.text"
  };
  
  return mimeTypes[extension || ""] || "application/octet-stream";
}

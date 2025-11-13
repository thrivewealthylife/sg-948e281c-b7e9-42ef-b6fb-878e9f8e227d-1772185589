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
  Download
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface DocumentUploadInputProps {
  onUploadComplete: (content: string, fileName: string, fileType: string) => void;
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
  const [documentInfo, setDocumentInfo] = useState<{
    name: string;
    size: string;
    type: string;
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

  const readFileContent = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const content = e.target?.result as string;
        resolve(content);
      };
      
      reader.onerror = () => {
        reject(new Error("Failed to read file"));
      };

      // Read as text for text-based files
      if (file.type.includes("text") || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
        reader.readAsText(file);
      } else {
        // For binary files like PDF, DOC, read as data URL
        reader.readAsDataURL(file);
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
    setDocumentInfo({
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
      type: file.type || "Unknown"
    });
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

  const handleProcess = async () => {
    if (!selectedFile) return;

    try {
      setIsProcessing(true);
      setProgress(30);

      const content = await readFileContent(selectedFile);
      setProgress(70);

      onUploadComplete(content, selectedFile.name, selectedFile.type);
      setProgress(100);

      toast({
        title: "Document processed!",
        description: `${selectedFile.name} has been successfully uploaded`
      });

      setTimeout(() => {
        setProgress(0);
      }, 1000);

    } catch (error) {
      console.error("Processing error:", error);
      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : "Failed to process document",
        variant: "destructive"
      });
      setProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setDocumentInfo(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove?.();
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-1">
        <Label>{label}</Label>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      {/* Upload Area */}
      {!selectedFile && (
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

      {/* Document Selected */}
      {selectedFile && documentInfo && (
        <div className="border rounded-lg p-4 space-y-4">
          {/* Document Info */}
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <File className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{documentInfo.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {documentInfo.size}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {documentInfo.type}
                </span>
              </div>
            </div>
          </div>

          {/* Processing Progress */}
          {isProcessing && (
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-center text-muted-foreground">
                Processing document... {progress}%
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {!isProcessing && progress === 0 && (
              <Button
                onClick={handleProcess}
                className="flex-1 gap-2"
                disabled={isProcessing}
              >
                <Upload className="w-4 h-4" />
                Upload & Process
              </Button>
            )}
            {progress === 100 && !isProcessing && (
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

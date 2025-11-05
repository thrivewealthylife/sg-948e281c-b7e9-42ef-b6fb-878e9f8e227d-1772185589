
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Camera, X, RotateCw, Check, Loader2 } from "lucide-react";
import { deviceAccessService } from "@/services/deviceAccessService";
import { useToast } from "@/hooks/use-toast";

interface CameraCaptureProps {
  onCapture: (blob: Blob) => void;
  onClose: () => void;
  facingMode?: "user" | "environment";
  quality?: "low" | "medium" | "high";
}

export function CameraCapture({ 
  onCapture, 
  onClose, 
  facingMode = "user",
  quality = "high" 
}: CameraCaptureProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentFacingMode, setCurrentFacingMode] = useState(facingMode);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    startCamera();

    return () => {
      deviceAccessService.cleanup();
    };
  }, [currentFacingMode]);

  const startCamera = async () => {
    setIsLoading(true);
    setError(null);

    const { stream, error } = await deviceAccessService.requestCameraAccess({
      video: true,
      facingMode: currentFacingMode,
      quality
    });

    if (error || !stream) {
      setError(error || "Failed to access camera");
      setIsLoading(false);
      toast({
        title: "Camera Error",
        description: error || "Failed to access camera",
        variant: "destructive"
      });
      return;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.onloadedmetadata = () => {
        videoRef.current?.play();
        setIsLoading(false);
      };
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current) return;

    const { blob, error } = await deviceAccessService.capturePhoto(videoRef.current);

    if (error || !blob) {
      toast({
        title: "Capture Error",
        description: error || "Failed to capture photo",
        variant: "destructive"
      });
      return;
    }

    // Show preview
    const imageUrl = URL.createObjectURL(blob);
    setCapturedImage(imageUrl);
  };

  const handleConfirm = async () => {
    if (!videoRef.current || !capturedImage) return;

    const { blob } = await deviceAccessService.capturePhoto(videoRef.current);
    if (blob) {
      onCapture(blob);
      deviceAccessService.cleanup();
      onClose();
    }
  };

  const handleRetake = () => {
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
      setCapturedImage(null);
    }
  };

  const handleFlipCamera = () => {
    setCurrentFacingMode(prev => prev === "user" ? "environment" : "user");
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
      setCapturedImage(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div className="relative w-full h-full">
        {/* Close button */}
        <button
          onClick={() => {
            deviceAccessService.cleanup();
            onClose();
          }}
          className="absolute top-4 right-4 z-10 p-3 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/70 transition-colors"
        >
          <X className="w-6 h-6 text-white" />
        </button>

        {/* Camera preview or captured image */}
        <div className="w-full h-full flex items-center justify-center bg-black">
          {capturedImage ? (
            <img
              src={capturedImage}
              alt="Captured"
              className="max-w-full max-h-full object-contain"
            />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}

          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <Loader2 className="w-12 h-12 text-white animate-spin" />
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6">
              <Card className="bg-red-900/90 border-red-700 p-6 max-w-md">
                <p className="text-white text-center">{error}</p>
                <Button
                  onClick={onClose}
                  className="w-full mt-4 bg-white text-black hover:bg-gray-200"
                >
                  Close
                </Button>
              </Card>
            </div>
          )}
        </div>

        {/* Controls */}
        {!error && !isLoading && (
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex items-center justify-center gap-4">
              {capturedImage ? (
                <>
                  <Button
                    onClick={handleRetake}
                    size="lg"
                    variant="outline"
                    className="rounded-full w-16 h-16 p-0 bg-white/10 border-white/30 hover:bg-white/20"
                  >
                    <RotateCw className="w-6 h-6 text-white" />
                  </Button>
                  <Button
                    onClick={handleConfirm}
                    size="lg"
                    className="rounded-full w-20 h-20 p-0 bg-green-600 hover:bg-green-700"
                  >
                    <Check className="w-8 h-8 text-white" />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={handleFlipCamera}
                    size="lg"
                    variant="outline"
                    className="rounded-full w-16 h-16 p-0 bg-white/10 border-white/30 hover:bg-white/20"
                  >
                    <RotateCw className="w-6 h-6 text-white" />
                  </Button>
                  <Button
                    onClick={handleCapture}
                    size="lg"
                    className="rounded-full w-20 h-20 p-0 bg-white hover:bg-gray-200"
                  >
                    <Camera className="w-8 h-8 text-black" />
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

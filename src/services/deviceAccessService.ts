import { supabase } from "@/integrations/supabase/client";

export interface MediaCaptureOptions {
  audio?: boolean;
  video?: boolean;
  facingMode?: "user" | "environment";
  quality?: "low" | "medium" | "high";
}

export interface RecordingOptions {
  maxDuration?: number; // in seconds
  mimeType?: string;
}

export interface UploadResult {
  url: string;
  path: string;
  error?: string;
}

class DeviceAccessService {
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recognition: any = null; // SpeechRecognition API
  private recognitionLang: string = "en-US";
  // Add audio metering state
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private levelRaf: number | null = null;
  private levelStream: MediaStream | null = null;
  private meterSource: MediaStreamAudioSourceNode | null = null;

  /**
   * Check if the browser supports required features
   */
  checkBrowserSupport() {
    return {
      camera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      microphone: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      speechRecognition: !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition),
      fileUpload: !!(window.File && window.FileReader && window.FileList && window.Blob)
    };
  }

  /**
   * Request camera access with specific options
   */
  async requestCameraAccess(options: MediaCaptureOptions = {}): Promise<{ stream: MediaStream | null; error: string | null }> {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return { stream: null, error: "Camera access is not supported in this browser" };
      }

      const constraints: MediaStreamConstraints = {
        video: options.video !== false ? {
          facingMode: options.facingMode || "user",
          width: { ideal: options.quality === "high" ? 1920 : options.quality === "low" ? 640 : 1280 },
          height: { ideal: options.quality === "high" ? 1080 : options.quality === "low" ? 480 : 720 }
        } : false,
        audio: options.audio ? {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true }
        } : false
      };

      this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log("[DeviceAccess] Camera access granted");
      
      return { stream: this.mediaStream, error: null };
    } catch (error: any) {
      console.error("[DeviceAccess] Camera access error:", error);
      
      let errorMessage = "Failed to access camera";
      if (error.name === "NotAllowedError") {
        errorMessage = "Camera access was denied. Please allow camera permissions in your browser settings.";
      } else if (error.name === "NotFoundError") {
        errorMessage = "No camera found on this device";
      } else if (error.name === "NotReadableError") {
        errorMessage = "Camera is already in use by another application";
      }
      
      return { stream: null, error: errorMessage };
    }
  }

  /**
   * Request microphone access
   */
  async requestMicrophoneAccess(): Promise<{ stream: MediaStream | null; error: string | null }> {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return { stream: null, error: "Microphone access is not supported in this browser" };
      }

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true }
        }
      });
      console.log("[DeviceAccess] Microphone access granted");
      
      return { stream: this.mediaStream, error: null };
    } catch (error: any) {
      console.error("[DeviceAccess] Microphone access error:", error);
      
      let errorMessage = "Failed to access microphone";
      if (error.name === "NotAllowedError") {
        errorMessage = "Microphone access was denied. Please allow microphone permissions in your browser settings.";
      } else if (error.name === "NotFoundError") {
        errorMessage = "No microphone found on this device";
      }
      
      return { stream: null, error: errorMessage };
    }
  }

  /**
   * Capture a photo from the camera
   */
  async capturePhoto(videoElement: HTMLVideoElement): Promise<{ blob: Blob | null; error: string | null }> {
    try {
      if (!this.mediaStream) {
        return { blob: null, error: "Camera is not active. Please start camera first." };
      }

      // Create canvas to capture frame
      const canvas = document.createElement("canvas");
      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      
      const context = canvas.getContext("2d");
      if (!context) {
        return { blob: null, error: "Failed to create canvas context" };
      }

      // Draw current video frame to canvas
      context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

      // Convert canvas to blob
      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            console.log("[DeviceAccess] Photo captured successfully");
            resolve({ blob, error: null });
          } else {
            resolve({ blob: null, error: "Failed to capture photo" });
          }
        }, "image/jpeg", 0.95);
      });
    } catch (error: any) {
      console.error("[DeviceAccess] Photo capture error:", error);
      return { blob: null, error: error.message || "Failed to capture photo" };
    }
  }

  /**
   * Start audio recording
   */
  async startRecording(options: RecordingOptions = {}): Promise<{ error: string | null }> {
    try {
      if (!this.mediaStream) {
        const { stream, error } = await this.requestMicrophoneAccess();
        if (error || !stream) {
          return { error: error || "Failed to access microphone" };
        }
      }

      this.recordedChunks = [];
      
      const mimeType = options.mimeType || "audio/webm";
      this.mediaRecorder = new MediaRecorder(this.mediaStream!, { mimeType });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      this.mediaRecorder.start();
      console.log("[DeviceAccess] Recording started");

      // Auto-stop after max duration if specified
      if (options.maxDuration) {
        setTimeout(() => {
          this.stopRecording();
        }, options.maxDuration * 1000);
      }

      return { error: null };
    } catch (error: any) {
      console.error("[DeviceAccess] Recording start error:", error);
      return { error: error.message || "Failed to start recording" };
    }
  }

  /**
   * Stop audio recording and return blob
   */
  async stopRecording(): Promise<{ blob: Blob | null; error: string | null }> {
    return new Promise((resolve) => {
      try {
        if (!this.mediaRecorder) {
          resolve({ blob: null, error: "No active recording" });
          return;
        }

        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.recordedChunks, { type: "audio/webm" });
          console.log("[DeviceAccess] Recording stopped, size:", blob.size);
          resolve({ blob, error: null });
        };

        this.mediaRecorder.stop();
      } catch (error: any) {
        console.error("[DeviceAccess] Recording stop error:", error);
        resolve({ blob: null, error: error.message || "Failed to stop recording" });
      }
    });
  }

  /**
   * Start speech recognition (voice-to-text)
   */
  startSpeechRecognition(
    onResult: (transcript: string, isFinal: boolean) => void,
    onEnd?: () => void,
    onError?: (error: string) => void,
    onLevel?: (level01: number) => void
  ): { error: string | null } {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        return { error: "Speech recognition is not supported in this browser. Try Chrome or Edge." };
      }

      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = this.recognitionLang;

      this.recognition.onresult = (event: any) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          const isFinal = event.results[i].isFinal;
          onResult(transcript, isFinal);
        }
      };

      this.recognition.onerror = (event: any) => {
        console.error("[DeviceAccess] Speech recognition error:", event.error);
        if (onError) {
          let errorMessage = "Speech recognition error";
          if (event.error === "not-allowed") {
            errorMessage = "Microphone access was denied. Please allow microphone permissions.";
          } else if (event.error === "no-speech") {
            errorMessage = "No speech detected. Please try again.";
          }
          onError(errorMessage);
        }
      };
      this.recognition.onend = () => {
        console.log("[DeviceAccess] Speech recognition ended");
        // Stop metering when recognition session ends
        this.stopLevelMonitor();
        if (onEnd) onEnd();
      };

      this.recognition.start();
      console.log("[DeviceAccess] Speech recognition started");
      // Start metering if requested
      if (onLevel) {
        this.startLevelMonitor(onLevel).catch((e) => {
          console.warn("[DeviceAccess] Could not start level monitor:", e);
        });
      }
      
      return { error: null };
    } catch (error: any) {
      console.error("[DeviceAccess] Speech recognition start error:", error);
      return { error: error.message || "Failed to start speech recognition" };
    }
  }

  // Start a lightweight input level monitor using WebAudio
  private async startLevelMonitor(onLevel: (level01: number) => void) {
    try {
      // Reuse existing stream if available; otherwise request a small audio-only stream
      if (!this.levelStream) {
        this.levelStream = this.mediaStream || (await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: { ideal: true },
            noiseSuppression: { ideal: true },
            autoGainControl: { ideal: true }
          },
          video: false
        }));
      }
      if (!this.levelStream) return;

      // Create AudioContext and analyser
      this.audioCtx = this.audioCtx || new (window.AudioContext || (window as any).webkitAudioContext)();
      this.meterSource = this.audioCtx.createMediaStreamSource(this.levelStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.meterSource.connect(this.analyser);

      const bufferLength = this.analyser.fftSize;
      const dataArray = new Uint8Array(bufferLength);

      const loop = () => {
        if (!this.analyser) return;
        this.analyser.getByteTimeDomainData(dataArray);
        // Compute RMS level normalized ~0..1
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = (dataArray[i] - 128) / 128; // -1..1
          sum += v * v;
        }
        const rms = Math.sqrt(sum / bufferLength);
        const level = Math.min(1, Math.max(0, rms * 2.5)); // boost
        onLevel(level);
        this.levelRaf = requestAnimationFrame(loop);
      };
      this.levelRaf = requestAnimationFrame(loop);
    } catch (e) {
      // swallow – metering is optional
      console.warn("[DeviceAccess] Level monitor failed:", e);
    }
  }

  private stopLevelMonitor() {
    if (this.levelRaf) {
      cancelAnimationFrame(this.levelRaf);
      this.levelRaf = null;
    }
    try {
      if (this.meterSource) {
        try { this.meterSource.disconnect(); } catch {}
        this.meterSource = null;
      }
      if (this.analyser) {
        try { this.analyser.disconnect(); } catch {}
        this.analyser = null;
      }
      if (this.audioCtx) {
        // Don't call close() on shared contexts heavily; but since we created it, close to release
        try { this.audioCtx.close(); } catch {}
        this.audioCtx = null;
      }
      if (this.levelStream) {
        // If levelStream is separate from camera/mic recording, stop tracks safely
        try { this.levelStream.getTracks().forEach(t => t.stop()); } catch {}
        this.levelStream = null;
      }
    } catch {}
  }

  /**
   * Stop speech recognition
   */
  stopSpeechRecognition() {
    if (this.recognition) {
      this.recognition.stop();
      console.log("[DeviceAccess] Speech recognition stopped");
    }
    // Ensure level meter is stopped too
    this.stopLevelMonitor();
  }

  /**
   * Set speech recognition language (BCP-47, e.g. 'en-US', 'fr-FR')
   */
  setRecognitionLanguage(lang: string) {
    // Basic normalization/mapping for our supported languages
    const map: Record<string, string> = {
      en: "en-US",
      "en-US": "en-US",
      fr: "fr-FR",
      "fr-FR": "fr-FR",
      es: "es-ES",
      "es-ES": "es-ES",
      ar: "ar-SA",
      "ar-SA": "ar-SA"
    };
    this.recognitionLang = map[lang] || lang || "en-US";
    console.log("[DeviceAccess] Recognition language set to:", this.recognitionLang);
  }

  /**
   * Upload file to Supabase Storage
   */
  async uploadFile(
    file: File | Blob,
    bucket: string,
    path: string,
    userId?: string
  ): Promise<UploadResult> {
    try {
      const fileName = `${userId || "user"}-${Date.now()}-${file instanceof File ? file.name : "capture.jpg"}`;
      const filePath = `${path}/${fileName}`;

      console.log("[DeviceAccess] Uploading file to:", filePath);

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true
        });

      if (uploadError) {
        console.error("[DeviceAccess] Upload error:", uploadError);
        return { url: "", path: "", error: uploadError.message };
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      console.log("[DeviceAccess] File uploaded successfully:", publicUrl);

      return { url: publicUrl, path: filePath, error: undefined };
    } catch (error: any) {
      console.error("[DeviceAccess] Upload error:", error);
      return { url: "", path: "", error: error.message || "Failed to upload file" };
    }
  }

  /**
   * Stop all media streams and cleanup
   */
  cleanup() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
      console.log("[DeviceAccess] Media stream stopped");
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      this.mediaRecorder.stop();
    }

    if (this.recognition) {
      this.recognition.stop();
    }
  }

  /**
   * Select file from device (photos, videos, audio)
   */
  async selectFile(accept?: string): Promise<{ file: File | null; error: string | null }> {
    return new Promise((resolve) => {
      try {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = accept || "image/*,video/*,audio/*";
        
        input.onchange = (event) => {
          const target = event.target as HTMLInputElement;
          const file = target.files?.[0];
          
          if (file) {
            console.log("[DeviceAccess] File selected:", file.name, file.size);
            resolve({ file, error: null });
          } else {
            resolve({ file: null, error: "No file selected" });
          }
        };

        input.click();
      } catch (error: any) {
        console.error("[DeviceAccess] File selection error:", error);
        resolve({ file: null, error: error.message || "Failed to select file" });
      }
    });
  }
}

export const deviceAccessService = new DeviceAccessService();

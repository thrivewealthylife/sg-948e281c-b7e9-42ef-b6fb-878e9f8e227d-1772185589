import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface AnimatedBackgroundProps {
  /** Animation type - determines rendering method */
  animationType?: "lottie" | "webp" | "gif" | "css" | "video" | null;
  /** URL to animation file (Lottie JSON, WebP, GIF, or video) */
  animationUrl?: string;
  /** Fallback static image */
  imageUrl?: string;
  /** Video URL (legacy support) */
  videoUrl?: string;
  /** Alt text for accessibility */
  alt?: string;
  /** CSS gradient theme for fallback */
  gradientTheme?: "meditation" | "affirmation" | "gratitude" | "visualization";
  className?: string;
}

// CSS-only animated gradient themes
const CSS_GRADIENTS = {
  meditation: "bg-gradient-to-br from-indigo-900 via-purple-900 to-blue-900 animate-gradient",
  affirmation: "bg-gradient-to-br from-rose-900 via-pink-900 to-orange-900 animate-gradient",
  gratitude: "bg-gradient-to-br from-amber-900 via-orange-900 to-red-900 animate-gradient",
  visualization: "bg-gradient-to-br from-violet-900 via-purple-900 to-fuchsia-900 animate-gradient",
};

// Particle animation for CSS fallback
function ParticleCanvas({ theme }: { theme: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Particle system
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      opacity: number;
    }> = [];

    // Create particles
    const particleCount = 50;
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 1,
        opacity: Math.random() * 0.5 + 0.2,
      });
    }

    // Animation loop
    let animationFrame: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((particle) => {
        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Wrap around edges
        if (particle.x < 0) particle.x = canvas.width;
        if (particle.x > canvas.width) particle.x = 0;
        if (particle.y < 0) particle.y = canvas.height;
        if (particle.y > canvas.height) particle.y = 0;

        // Draw particle
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${particle.opacity})`;
        ctx.fill();
      });

      animationFrame = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrame);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ mixBlendMode: "screen" }}
    />
  );
}

export function AnimatedBackground({
  animationType,
  animationUrl,
  imageUrl,
  videoUrl,
  alt = "Background",
  gradientTheme = "meditation",
  className,
}: AnimatedBackgroundProps) {
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const lottieContainerRef = useRef<HTMLDivElement>(null);

  // Load Lottie animation dynamically
  useEffect(() => {
    if (animationType === "lottie" && animationUrl && lottieContainerRef.current) {
      setIsLoading(true);
      
      // Dynamic import to avoid bundling if not needed
      import("lottie-web").then((lottie) => {
        const animation = lottie.default.loadAnimation({
          container: lottieContainerRef.current!,
          renderer: "svg",
          loop: true,
          autoplay: true,
          path: animationUrl,
        });

        animation.addEventListener("DOMLoaded", () => {
          setIsLoading(false);
        });

        animation.addEventListener("error", () => {
          setError(true);
          setIsLoading(false);
        });

        return () => {
          animation.destroy();
        };
      }).catch(() => {
        setError(true);
        setIsLoading(false);
      });
    }
  }, [animationType, animationUrl]);

  // Priority rendering system
  return (
    <div className={cn("absolute inset-0 w-full h-full overflow-hidden", className)}>
      {/* 1. Lottie Animation (Highest Priority) - 10-50KB */}
      {animationType === "lottie" && animationUrl && !error && (
        <div ref={lottieContainerRef} className="absolute inset-0 w-full h-full" />
      )}

      {/* 2. Animated WebP/GIF - 100-500KB */}
      {(animationType === "webp" || animationType === "gif") && animationUrl && !error && (
        <img
          src={animationUrl}
          alt={alt}
          className="absolute inset-0 w-full h-full object-cover"
          onError={() => setError(true)}
          onLoad={() => setIsLoading(false)}
        />
      )}

      {/* 3. Video Background (Optional) - 5-50MB - This is for BACKGROUND videos that loop */}
      {(animationType === "video" || videoUrl) && (videoUrl || animationUrl) && !error && (
        <video
          src={videoUrl || animationUrl}
          className="absolute inset-0 w-full h-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onError={() => setError(true)}
          onLoadedData={() => setIsLoading(false)}
        />
      )}

      {/* 4. Static Image Fallback */}
      {(error || (!animationType && !videoUrl && imageUrl)) && imageUrl && (
        <img
          src={imageUrl}
          alt={alt}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            const target = e.currentTarget;
            target.style.display = "none";
          }}
        />
      )}

      {/* 5. CSS Animated Gradient (Ultimate Fallback) - 0KB */}
      {(error || (!animationType && !videoUrl && !imageUrl)) && (
        <div className={cn("absolute inset-0 w-full h-full", CSS_GRADIENTS[gradientTheme])}>
          <ParticleCanvas theme={gradientTheme} />
        </div>
      )}

      {/* Gradient overlays for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />
    </div>
  );
}
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FullscreenWaveAnimationProps {
  isActive: boolean;
  onClose: () => void;
  userName?: string;
  audioLevel?: number;
}

export function FullscreenWaveAnimation({
  isActive,
  onClose,
  userName,
  audioLevel = 0
}: FullscreenWaveAnimationProps) {
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      setTime((t) => t + 0.05);
    }, 50);

    return () => clearInterval(interval);
  }, [isActive]);

  if (!isActive) return null;

  // Generate wave paths based on audio level and time
  const generateWavePath = (offset: number, amplitude: number, frequency: number) => {
    const points: string[] = [];
    const width = 100; // percentage
    const steps = 100;
    
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * width;
      const normalizedLevel = Math.max(0.1, audioLevel); // Minimum 0.1 for always-visible waves
      const y = 50 + Math.sin((x / 10) * frequency + time + offset) * amplitude * normalizedLevel;
      points.push(`${x},${y}`);
    }
    
    return `M 0,100 L 0,${points[0].split(',')[1]} ${points.join(' L ')} L 100,100 Z`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-gradient-to-br from-purple-900/95 via-blue-900/95 to-indigo-900/95 backdrop-blur-md flex items-center justify-center"
    >
      {/* Close Button */}
      <Button
        onClick={onClose}
        variant="ghost"
        size="icon"
        className="absolute top-4 right-4 text-white/80 hover:text-white hover:bg-white/10 z-10"
      >
        <X className="h-6 w-6" />
      </Button>

      {/* Animated Waves Container */}
      <div className="relative w-full h-full flex items-center justify-center">
        {/* SVG Waves */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* Wave 1 - Purple */}
          <motion.path
            d={generateWavePath(0, 15, 1)}
            fill="url(#wave1Gradient)"
            opacity={0.3}
            animate={{
              d: generateWavePath(time * 0.5, 15, 1)
            }}
            transition={{ duration: 0.05 }}
          />
          
          {/* Wave 2 - Blue */}
          <motion.path
            d={generateWavePath(Math.PI / 2, 12, 1.5)}
            fill="url(#wave2Gradient)"
            opacity={0.3}
            animate={{
              d: generateWavePath(Math.PI / 2 + time * 0.4, 12, 1.5)
            }}
            transition={{ duration: 0.05 }}
          />
          
          {/* Wave 3 - Indigo */}
          <motion.path
            d={generateWavePath(Math.PI, 18, 0.8)}
            fill="url(#wave3Gradient)"
            opacity={0.3}
            animate={{
              d: generateWavePath(Math.PI + time * 0.6, 18, 0.8)
            }}
            transition={{ duration: 0.05 }}
          />
          
          {/* Wave 4 - Cyan */}
          <motion.path
            d={generateWavePath(Math.PI * 1.5, 10, 2)}
            fill="url(#wave4Gradient)"
            opacity={0.3}
            animate={{
              d: generateWavePath(Math.PI * 1.5 + time * 0.3, 10, 2)
            }}
            transition={{ duration: 0.05 }}
          />

          {/* Gradient Definitions */}
          <defs>
            <linearGradient id="wave1Gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="wave2Gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="wave3Gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="wave4Gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>

        {/* Center Content */}
        <div className="relative z-10 text-center space-y-6">
          {/* Pulsing Circle */}
          <motion.div
            className="mx-auto w-32 h-32 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center"
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <motion.div
              className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-400 to-blue-400"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.8, 1, 0.8]
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            />
          </motion.div>

          {/* Text Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-2"
          >
            <h2 className="text-4xl font-bold text-white">
              {userName ? `Speaking with ${userName}` : "Voice Call Active"}
            </h2>
            <p className="text-xl text-white/80">
              I'm listening...
            </p>
          </motion.div>

          {/* Audio Level Indicator */}
          <motion.div
            className="flex justify-center gap-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2 bg-white/60 rounded-full"
                animate={{
                  height: [20, 40, 20],
                  opacity: audioLevel > 0.1 ? [0.5, 1, 0.5] : [0.3, 0.5, 0.3]
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.1,
                  ease: "easeInOut"
                }}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
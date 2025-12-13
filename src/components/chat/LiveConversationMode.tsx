import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LiveConversationModeProps {
  isActive: boolean;
  onEndCall: () => void;
  coachName: string;
  coachGender: "male" | "female";
  voiceStatus: "idle" | "listening" | "thinking" | "speaking";
}

export function LiveConversationMode({
  isActive,
  onEndCall,
  coachName,
  coachGender,
  voiceStatus,
}: LiveConversationModeProps) {
  const [duration, setDuration] = useState(0);

  // Timer for conversation duration
  useEffect(() => {
    if (!isActive) {
      setDuration(0);
      return;
    }

    const interval = setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive]);

  // Format duration as MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Status messages
  const statusMessages = {
    idle: "Ready to listen",
    listening: "Listening...",
    thinking: "Thinking...",
    speaking: "Speaking...",
  };

  // Status colors
  const statusColors = {
    idle: "bg-slate-500",
    listening: "bg-green-500",
    thinking: "bg-yellow-500",
    speaking: "bg-blue-500",
  };

  if (!isActive) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center"
      >
        {/* Coach Info */}
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-white mb-2">{coachName}</h1>
          <p className="text-lg text-slate-300">Your AI Coach</p>
        </motion.div>

        {/* Animated Voice Visualization */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring" }}
          className="relative mb-12"
        >
          {/* Pulsing circle */}
          <motion.div
            animate={{
              scale: voiceStatus === "listening" ? [1, 1.2, 1] : voiceStatus === "speaking" ? [1, 1.3, 1] : 1,
              opacity: voiceStatus === "idle" ? 0.5 : 1,
            }}
            transition={{
              duration: 1.5,
              repeat: voiceStatus !== "idle" ? Infinity : 0,
              ease: "easeInOut",
            }}
            className={cn(
              "w-48 h-48 rounded-full flex items-center justify-center",
              statusColors[voiceStatus]
            )}
          >
            {/* Inner circle */}
            <motion.div
              animate={{
                scale: voiceStatus === "speaking" ? [1, 0.8, 1] : 1,
              }}
              transition={{
                duration: 0.8,
                repeat: voiceStatus === "speaking" ? Infinity : 0,
              }}
              className="w-32 h-32 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center"
            >
              <Phone className="w-16 h-16 text-white" />
            </motion.div>
          </motion.div>

          {/* Concentric rings */}
          {voiceStatus !== "idle" && (
            <>
              <motion.div
                animate={{
                  scale: [1, 1.5, 1],
                  opacity: [0.3, 0, 0.3],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
                className={cn(
                  "absolute inset-0 rounded-full border-4 border-white/30",
                  "-m-6"
                )}
              />
              <motion.div
                animate={{
                  scale: [1, 1.8, 1],
                  opacity: [0.2, 0, 0.2],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeOut",
                  delay: 0.5,
                }}
                className={cn(
                  "absolute inset-0 rounded-full border-4 border-white/20",
                  "-m-12"
                )}
              />
            </>
          )}
        </motion.div>

        {/* Status Message */}
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center mb-8"
        >
          <p className="text-2xl font-medium text-white mb-2">
            {statusMessages[voiceStatus]}
          </p>
          {voiceStatus === "listening" && (
            <p className="text-sm text-slate-400 mt-2">
              Speak naturally - I'm listening
            </p>
          )}
          <p className="text-lg text-slate-400">{formatDuration(duration)}</p>
        </motion.div>

        {/* Waveform Visualization (when speaking/listening) */}
        {(voiceStatus === "listening" || voiceStatus === "speaking") && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-1 mb-12"
          >
            {[...Array(7)].map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  height: voiceStatus === "listening" ? [20, 60, 20] : [20, 80, 20],
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.1,
                }}
                className="w-2 bg-white/60 rounded-full"
                style={{ minHeight: "20px" }}
              />
            ))}
          </motion.div>
        )}

        {/* End Call Button */}
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={onEndCall}
            size="lg"
            variant="destructive"
            className="rounded-full w-20 h-20 shadow-2xl hover:scale-110 transition-transform"
          >
            <PhoneOff className="w-10 h-10" />
          </Button>
          <p className="text-sm text-slate-400 mt-4 text-center">End Call</p>
        </motion.div>

        {/* Emergency Stop (double-tap protection) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          className="absolute bottom-4 left-4 right-4 text-center"
        >
          <p className="text-xs text-white/60">
            Tap End Call to stop the conversation
          </p>
        </motion.div>

        {/* Subtle gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-radial from-transparent via-transparent to-slate-900/50 pointer-events-none" />
      </motion.div>
    </AnimatePresence>
  );
}
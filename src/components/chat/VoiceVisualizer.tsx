import { useEffect, useMemo, useRef, useState } from "react";

export interface VoiceVisualizerProps {
  active?: boolean;
  bars?: number;
  className?: string;
  height?: number | string;
  inputLevel?: number;
  mode?: "input" | "output" | "auto";
}

export function VoiceVisualizer({
  active = false,
  bars = 20,
  className = "",
  height = 40,
  inputLevel,
  mode = "auto"
}: VoiceVisualizerProps) {
  const [levels, setLevels] = useState<number[]>(
    () => Array.from({ length: bars }, () => 0.2 + Math.random() * 0.3)
  );
  const rafRef = useRef<number | null>(null);
  const lastTick = useRef<number>(0);

  const barWidth = useMemo(() => {
    if (bars <= 10) return 8;
    if (bars <= 16) return 6;
    if (bars <= 24) return 4;
    return 3;
  }, [bars]);

  // Color scheme based on mode
  const colors = useMemo(() => {
    if (mode === "input") {
      return {
        from: "from-blue-500",
        via: "via-cyan-500",
        to: "to-teal-500",
        bg: "from-blue-500/10 via-cyan-500/10 to-teal-500/10",
        border: "border-blue-500/20",
        shadow: "shadow-blue-500/30"
      };
    } else if (mode === "output") {
      return {
        from: "from-purple-500",
        via: "via-pink-500",
        to: "to-rose-500",
        bg: "from-purple-500/10 via-pink-500/10 to-rose-500/10",
        border: "border-purple-500/20",
        shadow: "shadow-purple-500/30"
      };
    }
    // Auto mode (gradient from input to output)
    return {
      from: "from-emerald-500",
      via: "via-blue-500",
      to: "to-purple-500",
      bg: "from-emerald-500/10 via-blue-500/10 to-purple-500/10",
      border: "border-emerald-500/20",
      shadow: "shadow-emerald-500/30"
    };
  }, [mode]);

  useEffect(() => {
    function animate(ts: number) {
      const elapsed = ts - lastTick.current;
      const interval = inputLevel !== undefined ? 50 : 110; // Faster updates with real audio data
      if (elapsed >= interval) {
        lastTick.current = ts;
        setLevels((prev) => {
          if (inputLevel !== undefined && active) {
            // Real audio data - create responsive waveform
            const base = Math.max(0.02, Math.min(1, inputLevel * 2)); // Amplify input
            return prev.map((v, i) => {
              // Create wave pattern with phase shift
              const phase = (i / bars) * Math.PI * 2;
              const wave = Math.sin(phase + ts * 0.003) * 0.2;
              const spread = 0.7 + ((i % 5) * 0.06);
              const target = Math.max(0.08, Math.min(1, base * spread * (0.9 + wave)));
              return v + (target - v) * 0.5; // Smooth interpolation
            });
          }
          // Fallback synthetic animation when no real input
          return prev.map((v, i) => {
            const phase = (i / bars) * Math.PI * 2;
            const wave = Math.sin(phase + ts * 0.002) * 0.3;
            const target = 0.15 + Math.random() * 0.6 + wave;
            return v + (target - v) * 0.35;
          });
        });
      }
      rafRef.current = requestAnimationFrame(animate);
    }

    if (active) {
      lastTick.current = performance.now();
      rafRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, inputLevel, bars]);

  // Show visualizer when active
  if (!active) {
    return null;
  }

  return (
    <div
      className={`w-full overflow-hidden rounded-xl bg-gradient-to-r ${colors.bg} backdrop-blur-sm border ${colors.border} ${className}`}
      role="img"
      aria-label={`${mode === "input" ? "Microphone" : mode === "output" ? "Speaker" : "Voice"} activity visualizer`}
      style={{ height }}
    >
      <div className="flex items-end justify-center h-full gap-1 px-3">
        {levels.map((v, i) => (
          <div
            key={i}
            className={`rounded-full bg-gradient-to-t ${colors.from} ${colors.via} ${colors.to} shadow-lg ${colors.shadow}`}
            style={{
              width: barWidth,
              height: `${Math.max(15, Math.min(95, v * 100))}%`,
              transition: "height 80ms ease-out"
            }}
          />
        ))}
      </div>
    </div>
  );
}
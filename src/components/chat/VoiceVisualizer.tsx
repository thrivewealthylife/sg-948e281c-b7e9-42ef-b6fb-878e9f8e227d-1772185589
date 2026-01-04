import { useMemo } from "react";
import { cn } from "@/lib/utils";

export interface VoiceVisualizerProps {
  active?: boolean;
  bars?: number;
  height?: number;
  gap?: number;
  inputLevel?: number; // 0 to 1
  audioLevel?: number; // Alias for inputLevel (legacy support)
  mode?: "input" | "output";
  color?: string;      // Legacy prop
  label?: string;      // Label to display
  className?: string;
}

export function VoiceVisualizer({
  active = false,
  bars = 20,
  height = 40,
  gap = 4,
  inputLevel = 0,
  audioLevel,
  mode = "input",
  color = "blue",
  label,
  className
}: VoiceVisualizerProps) {
  // Use audioLevel if inputLevel is not provided (backwards compatibility)
  const level = audioLevel !== undefined ? audioLevel : inputLevel;

  // Calculate bar heights
  const levels = useMemo(() => {
    // If not active and level is 0, show minimal activity
    const effectiveLevel = active ? Math.max(0.05, level) : level;
    const base = Math.max(0.02, Math.min(1, effectiveLevel * 2)); // Amplify input
    
    return Array.from({ length: bars }, (_, i) => {
      if (!active && level < 0.01) return 0.1; // Idle state
      
      // Create wave pattern with phase shift
      const phase = (i / bars) * Math.PI * 2;
      // Use a fixed time-like value for SSR/snapshot consistency if needed, 
      // but here we want animation so we'd typically use requestAnimationFrame or similar.
      // For simplicity in this static render, we assume random-ish variation
      const wave = Math.sin(phase + (Date.now() / 100)) * 0.2;
      const spread = 0.7 + ((i % 5) * 0.06);
      const target = Math.max(0.08, Math.min(1, base * spread * (0.9 + wave)));
      return target;
    });
  }, [level, bars, active]);

  // Determine colors
  const colors = useMemo(() => {
    if (color === "purple" || mode === "output") {
      return {
        bg: "from-purple-500/10 to-indigo-500/10",
        border: "border-purple-500/20",
        from: "from-purple-500",
        via: "via-indigo-500",
        to: "to-blue-500",
        shadow: "shadow-purple-500/20"
      };
    }
    return {
      bg: "from-blue-500/10 to-cyan-500/10",
      border: "border-blue-500/20",
      from: "from-blue-500",
      via: "via-cyan-500",
      to: "to-teal-500",
      shadow: "shadow-blue-500/20"
    };
  }, [color, mode]);

  // Show visualizer when active or has level
  if (!active && level === 0) {
    return null;
  }

  const barWidth = `${100 / bars}%`;

  return (
    <div
      className={cn(
        `w-full overflow-hidden rounded-xl bg-gradient-to-r ${colors.bg} backdrop-blur-sm border ${colors.border}`,
        className
      )}
      role="img"
      aria-label={`${mode === "input" ? "Microphone" : mode === "output" ? "Speaker" : "Voice"} activity visualizer`}
      style={{ height }}
    >
      <div className="flex items-end justify-center h-full gap-[2px] px-3 pb-1 relative">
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
      {label && (
        <div className="absolute top-1 left-2 text-[10px] uppercase font-bold tracking-wider text-muted-foreground/50 pointer-events-none z-10">
          {label}
        </div>
      )}
    </div>
  );
}
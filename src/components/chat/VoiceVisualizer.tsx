import { useEffect, useMemo, useRef, useState } from "react";

export interface VoiceVisualizerProps {
  active?: boolean;
  bars?: number;
  className?: string;
  height?: number | string;
  inputLevel?: number;
}

export function VoiceVisualizer({
  active = false,
  bars = 20,
  className = "",
  height = 40,
  inputLevel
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

  useEffect(() => {
    function animate(ts: number) {
      const elapsed = ts - lastTick.current;
      const interval = inputLevel !== undefined ? 80 : 110;
      if (elapsed >= interval) {
        lastTick.current = ts;
        setLevels((prev) => {
          if (inputLevel !== undefined && active) {
            const base = Math.max(0.02, Math.min(1, inputLevel));
            return prev.map((v, i) => {
              const spread = 0.6 + ((i % 5) * 0.08);
              const target = Math.max(0.08, Math.min(1, base * spread * (0.85 + Math.random() * 0.25)));
              return v + (target - v) * 0.4;
            });
          }
          // Fallback synthetic animation when no real input
          return prev.map((v) => {
            const target = 0.15 + Math.random() * 0.85;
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

  // 🎯 Show visualizer even when not receiving audio input
  // This ensures it's visible during voice chat
  if (!active) {
    return null;
  }

  return (
    <div
      className={`w-full overflow-hidden rounded-xl bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-purple-500/10 backdrop-blur-sm border border-emerald-500/20 ${className}`}
      role="img"
      aria-label="Voice activity visualizer"
      style={{ height }}
    >
      <div className="flex items-end justify-center h-full gap-1 px-3">
        {levels.map((v, i) => (
          <div
            key={i}
            className="rounded-full bg-gradient-to-t from-emerald-500 via-blue-500 to-purple-500 shadow-lg shadow-emerald-500/30"
            style={{
              width: barWidth,
              height: `${Math.max(15, Math.min(95, v * 100))}%`,
              transition: "height 120ms ease-out"
            }}
          />
        ))}
      </div>
    </div>
  );
}

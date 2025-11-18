import { useEffect, useMemo, useRef, useState } from "react";

export interface VoiceVisualizerProps {
  active?: boolean;
  bars?: number;
  className?: string;
  height?: number;
  inputLevel?: number;
}

export function VoiceVisualizer({
  active = false,
  bars = 16,
  className = "",
  height = 18,
  inputLevel
}: VoiceVisualizerProps) {
  const [levels, setLevels] = useState<number[]>(
    () => Array.from({ length: bars }, () => 0.2 + Math.random() * 0.3)
  );
  const rafRef = useRef<number | null>(null);
  const lastTick = useRef<number>(0);

  const barWidth = useMemo(() => {
    if (bars <= 10) return 6;
    if (bars <= 16) return 4;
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
              const spread = 0.6 + ((i % 5) * 0.08); // gentle variation across bars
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

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-emerald-500/15 bg-emerald-500/[0.06] backdrop-blur-sm ${className}`}
      aria-hidden={!active}
      role="img"
      aria-label={active ? "Listening…" : "Idle"}
      style={{ height }}
    >
      <div className="flex items-end justify-center h-full gap-[2px] px-2">
        {levels.map((v, i) => (
          <div
            key={i}
            className="rounded-full bg-gradient-to-b from-emerald-400/80 to-emerald-600/70 shadow-[0_1px_6px_rgba(16,185,129,0.25)]"
            style={{
              width: barWidth,
              height: `${Math.max(12, Math.min(100, v * 100))}%`,
              transition: "height 120ms ease"
            }}
          />
        ))}
      </div>
    </div>
  );
}

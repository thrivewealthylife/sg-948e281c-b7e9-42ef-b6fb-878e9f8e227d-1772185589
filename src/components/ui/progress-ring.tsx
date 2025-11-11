import { cn } from "@/lib/utils";

interface ProgressRingProps {
  progress: number;
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}

export function ProgressRing({
  progress,
  size = "md",
  label,
  className,
}: ProgressRingProps) {
  const sizeClasses = {
    sm: { dimension: "w-12 h-12", stroke: 2, text: "text-xs" },
    md: { dimension: "w-20 h-20", stroke: 4, text: "text-sm" },
    lg: { dimension: "w-24 h-24", stroke: 6, text: "text-base" },
  };
  const selectedSize = sizeClasses[size];
  const radius = (parseInt(selectedSize.dimension.split("-")[1]) * 2 - selectedSize.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={cn(
          "relative inline-flex items-center justify-center",
          selectedSize.dimension,
          className
        )}
      >
        <svg className="w-full h-full">
          <circle
            className="text-muted/50"
            strokeWidth={selectedSize.stroke}
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx="50%"
            cy="50%"
          />
          <circle
            className="text-brand-primary"
            strokeWidth={selectedSize.stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx="50%"
            cy="50%"
            style={{ transition: "stroke-dashoffset 0.35s", transform: "rotate(-90deg)", transformOrigin: "50% 50%" }}
          />
        </svg>
        <span
          className={cn(
            "absolute flex items-center justify-center font-bold text-foreground",
            selectedSize.text
          )}
        >
          {Math.round(progress)}%
        </span>
      </div>
      {label && <p className="text-xs text-muted-foreground">{label}</p>}
    </div>
  );
}

interface ProgressBarProps {
  /** 0-1 的进度 */
  progress: number;
  accent: string;
}

/** 当前级别的进度条,带流光效果 */
export function ProgressBar({ progress, accent }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return (
    <div className="h-4 w-full overflow-hidden rounded bg-black/35 p-[3px] ring-1 ring-white/10">
      <div
        className="relative h-full rounded-sm transition-[width] duration-500 ease-linear"
        style={{
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${accent}aa, ${accent})`,
          boxShadow: `0 0 18px ${accent}55`,
        }}
      >
        <div className="progress-fill absolute inset-0 animate-flow rounded-sm" />
      </div>
    </div>
  );
}

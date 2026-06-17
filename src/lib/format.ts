/** 时间与杂项格式化工具 */

/** 秒数 → "MM:SS"(或 "H:MM:SS" 当超过 1 小时) */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** 时间戳 → "HH:MM" 本地时间 */
export function formatTimeOfDay(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 秒数 → "15 分钟" / "1 小时 5 分钟" */
export function formatDurationMin(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分钟`;
}

/** 秒数 → 简短耗时,如 "15:00" 或 "1:05:00" */
export function formatElapsed(seconds: number): string {
  return formatClock(seconds);
}

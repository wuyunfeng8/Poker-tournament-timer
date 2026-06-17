import type { BlindLevel } from "@/types/tournament";
import { blindsLabel, formatChips } from "@/lib/blinds";
import { Icon } from "./Icon";

interface BlindCardProps {
  level: BlindLevel | undefined;
  title: string;
  /** 作为「下一级」时显示更弱化 */
  subtle?: boolean;
}

/** 当前 / 下一级盲注信息卡 */
export function BlindCard({ level, title, subtle = false }: BlindCardProps) {
  if (!level) {
    return (
      <div className="panel blind-card text-center">
        <div className="blind-card__label">{title}</div>
        <div className="mt-3 text-2xl font-semibold text-white/42">已结束</div>
      </div>
    );
  }

  if (level.isBreak) {
    return (
      <div className="panel blind-card text-center">
        <div className="blind-card__label">{title}</div>
        <div className="mt-3 flex items-center justify-center gap-2 text-3xl font-black text-emerald-300">
          <Icon name="break" size={28} />
          休息时间
        </div>
        <div className="mt-2 text-sm text-white/52">
          上一级 {blindsLabel(level)} · 前注 {formatChips(level.ante)}
        </div>
      </div>
    );
  }

  return (
    <div className={["panel blind-card", subtle ? "blind-card--next" : ""].join(" ")}>
      <div className="blind-card__label">{title}</div>
      <div className="mt-3 flex items-baseline justify-center gap-2">
        <span className={["font-mono font-black", subtle ? "text-5xl" : "text-6xl"].join(" ")}>
          {blindsLabel(level)}
        </span>
      </div>
      <div className="mt-3 text-base text-white/62">
        前注 <span className="text-gold font-bold">{level.ante > 0 ? formatChips(level.ante) : "无"}</span>
      </div>
    </div>
  );
}

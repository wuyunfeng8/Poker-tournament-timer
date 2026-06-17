import { Drawer } from "./Drawer";
import { useTournamentStore } from "@/store/tournament";
import { blindsLabel, formatChips } from "@/lib/blinds";
import { formatTimeOfDay, formatDurationMin } from "@/lib/format";
import { Icon } from "./Icon";

interface HistoryPanelProps {
  open: boolean;
  onClose: () => void;
}

/** 已完成级别的时间轴历史 */
export function HistoryPanel({ open, onClose }: HistoryPanelProps) {
  const history = useTournamentStore((s) => s.history);

  return (
    <Drawer open={open} onClose={onClose} title="历史记录">
      {history.length === 0 ? (
        <p className="py-10 text-center text-sm text-white/40">
          尚无已完成级别
        </p>
      ) : (
        <ol className="relative space-y-3 border-l border-white/15 pl-5">
          {history
            .slice()
            .reverse()
            .map((h, i) => (
              <li key={`${history.length - i}`} className="relative">
                <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-amber-400/80 ring-4 ring-amber-400/15" />
                <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={[
                        "font-semibold",
                        h.isBreak ? "text-emerald-300" : "text-amber-50",
                      ].join(" ")}
                    >
                      {h.isBreak ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Icon name="break" size={15} />
                          休息
                        </span>
                      ) : (
                        `第 ${h.level} 级`
                      )}
                    </span>
                    <span className="text-xs text-white/45">
                      {formatTimeOfDay(h.startedAt)} – {formatTimeOfDay(h.endedAt)}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-white/65">
                    {h.isBreak ? (
                      <span>休息结束</span>
                    ) : (
                      <>
                        盲注 <span className="font-mono">{blindsLabel({
                          level: h.level,
                          smallBlind: h.smallBlind,
                          bigBlind: h.bigBlind,
                          ante: h.ante,
                          durationMin: 0,
                        })}</span>
                        {h.ante > 0 && (
                          <span className="ml-2">前注 {formatChips(h.ante)}</span>
                        )}
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-white/40">
                    实际 {formatDurationMin(Math.round(h.actualSeconds / 60))}
                  </div>
                </div>
              </li>
            ))}
        </ol>
      )}
    </Drawer>
  );
}

import { useTournamentStore } from "@/store/tournament";
import { levelTotalSeconds } from "@/store/tournament";
import { Countdown } from "./Countdown";
import { BlindCard } from "./BlindCard";
import { ProgressBar } from "./ProgressBar";
import { Controls } from "./Controls";
import { Icon } from "./Icon";

/** 主计时大屏 —— 比赛运行时的核心展示区 */
export function MainDisplay() {
  const config = useTournamentStore((s) => s.config);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const secondsRemaining = useTournamentStore((s) => s.secondsRemaining);
  const status = useTournamentStore((s) => s.status);
  const toggle = useTournamentStore((s) => s.toggle);
  const skipLevel = useTournamentStore((s) => s.skipLevel);
  const reset = useTournamentStore((s) => s.reset);

  const current = config.blinds[currentIndex];
  const next = config.blinds[currentIndex + 1];
  const total = levelTotalSeconds(current);
  const progress = total > 0 ? 1 - secondsRemaining / total : 0;
  const warning = status === "running" && secondsRemaining <= 10 && secondsRemaining > 0;
  const isBreak = !!current?.isBreak;

  return (
    <section className="flex flex-col items-stretch gap-5 lg:gap-6">
      {/* 级别标题条 */}
      <div className="status-strip flex items-center justify-center gap-2.5 text-center">
        {isBreak ? (
          <span className="chip-label chip-label--break">
            <Icon name="break" size={17} />
            休息中
          </span>
        ) : (
          <span className="chip-label chip-label--level">
            <Icon name="clock" size={17} />
            第 {current?.level ?? "-"} 级
          </span>
        )}
        <span className="chip-label">
          {config.name}
        </span>
      </div>

      {/* 倒计时 + 盲注 */}
      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.85fr)] lg:gap-6">
        <div className="panel timer-panel relative flex min-h-[360px] flex-col items-center justify-center gap-7 p-6 sm:p-8 lg:min-h-[500px]">
          <Countdown
            seconds={secondsRemaining}
            warning={warning}
            paused={status === "paused"}
          />
          <div className="w-full max-w-2xl">
            <ProgressBar progress={progress} accent={config.accentColor} />
          </div>
        </div>

        <div className="grid gap-5">
          <BlindCard level={current} title={isBreak ? "当前 · 休息" : "当前盲注"} />
          <BlindCard level={next} title="下一级" subtle />
        </div>
      </div>

      {/* 控制按钮 */}
      <Controls
        status={status}
        canSkip={currentIndex < config.blinds.length - 1}
        onToggle={toggle}
        onSkip={skipLevel}
        onReset={reset}
      />
    </section>
  );
}

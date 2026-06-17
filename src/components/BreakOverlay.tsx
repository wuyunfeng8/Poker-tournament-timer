import { AnimatePresence, motion } from "framer-motion";
import { useTournamentStore } from "@/store/tournament";
import { Countdown } from "./Countdown";
import { blindsLabel } from "@/lib/blinds";
import { Icon } from "./Icon";

/** 休息时的全屏覆盖层,提示「休息中」并预告下一级 */
export function BreakOverlay() {
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const config = useTournamentStore((s) => s.config);
  const secondsRemaining = useTournamentStore((s) => s.secondsRemaining);
  const status = useTournamentStore((s) => s.status);
  const toggle = useTournamentStore((s) => s.toggle);
  const skipLevel = useTournamentStore((s) => s.skipLevel);
  const reset = useTournamentStore((s) => s.reset);

  const current = config.blinds[currentIndex];
  const next = config.blinds[currentIndex + 1];
  const isBreak = !!current?.isBreak;
  const show = isBreak && status !== "idle";
  const canSkip = currentIndex < config.blinds.length - 1;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="break-overlay fixed inset-0 z-30 flex flex-col items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.25, 0.8, 0.25, 1] }}
        >
          <div className="mb-5 flex items-center gap-3 text-3xl font-black text-emerald-300">
            <Icon name="break" size={32} />
            <span>休息时间</span>
          </div>

          <Countdown
            seconds={secondsRemaining}
            warning={status === "running" && secondsRemaining <= 10 && secondsRemaining > 0}
            paused={status === "paused"}
          />

          {next && !next.isBreak && (
            <div className="panel mt-8 min-w-[300px] px-8 py-6 text-center">
              <div className="text-sm font-semibold text-white/52">
                下一级盲注
              </div>
              <div className="mt-2 font-mono text-4xl font-bold text-gold">
                {blindsLabel(next)}
              </div>
              {next.ante > 0 && (
                <div className="mt-1 text-white/60">前注 {next.ante}</div>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button className="btn btn-primary min-w-[130px]" onClick={toggle}>
              <Icon name={status === "running" ? "pause" : "play"} size={21} />
              {status === "running" ? "暂停" : "继续"}
            </button>
            <button
              className="btn btn-ghost"
              disabled={!canSkip}
              onClick={skipLevel}
            >
              <Icon name="skip" size={21} />
              跳过休息
            </button>
            <button className="btn btn-danger" onClick={reset}>
              <Icon name="reset" size={20} />
              重置
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

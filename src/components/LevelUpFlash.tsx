import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTournamentStore } from "@/store/tournament";
import { blindsLabel } from "@/lib/blinds";
import type { BlindLevel } from "@/types/tournament";
import { Icon } from "./Icon";

/**
 * 升级闪现提示:监听当前级别编号变化,在新级别开始时全屏闪现一次。
 * 区分「正式级别」与「休息」两种文案。
 */
export function LevelUpFlash() {
  const config = useTournamentStore((s) => s.config);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const status = useTournamentStore((s) => s.status);

  const [flash, setFlash] = useState<BlindLevel | null>(null);

  useEffect(() => {
    if (status === "idle") {
      setFlash(null);
      return;
    }
    const current = config.blinds[currentIndex];
    if (!current || current.isBreak) {
      setFlash(null);
      return;
    }
    setFlash(current);
    const t = setTimeout(() => setFlash(null), 1450);
    return () => clearTimeout(t);
  }, [currentIndex, status, config.blinds]);

  return (
    <AnimatePresence>
      {flash && (
        <motion.div
          key={flash.level}
          className="pointer-events-none fixed left-1/2 top-[13vh] z-30 w-[min(560px,calc(100vw-2rem))]"
          style={{ x: "-50%" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.25, 0.8, 0.25, 1] }}
        >
          <motion.div
            className="level-flash-card relative text-center"
            initial={{ y: -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          >
            {flash.isBreak ? (
              <>
                <div className="flex items-center justify-center gap-2 text-2xl font-black text-emerald-300">
                  <Icon name="break" size={25} />
                  休息时间
                </div>
                <div className="mt-2 text-lg text-white/70">
                  放松一下,稍后继续
                </div>
              </>
            ) : (
              <>
                <div className="text-base font-black text-amber-200/84">
                  第 {flash.level} 级
                </div>
                <div className="mt-2 font-mono text-5xl font-black text-gold sm:text-6xl">
                  {blindsLabel(flash)}
                </div>
                {flash.ante > 0 && (
                  <div className="mt-2 text-base font-semibold text-white/70">
                    前注 {flash.ante}
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

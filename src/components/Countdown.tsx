import { motion } from "framer-motion";
import { formatClock } from "@/lib/format";

interface CountdownProps {
  seconds: number;
  /** 是否处于警告区(最后 10 秒) */
  warning: boolean;
  paused: boolean;
}

/** 巨型倒计时数字;最后 10 秒变红并脉冲 */
export function Countdown({ seconds, warning, paused }: CountdownProps) {
  return (
    <div className="relative flex min-h-[9rem] items-center justify-center sm:min-h-[12rem] lg:min-h-[15rem]">
      <motion.div
        className={["timer-digits text-[length:var(--timer-size)]", warning ? "timer-digits--warning" : ""].join(" ")}
        style={
          {
            "--timer-size": "clamp(5.4rem, 17vw, 15.5rem)",
          } as React.CSSProperties
        }
        animate={
          warning
            ? { opacity: [1, 0.9, 1] }
            : { scale: 1 }
        }
        transition={
          warning
            ? { duration: 1.2, repeat: Infinity, ease: [0.4, 0, 0.2, 1] }
            : { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }
        }
      >
        {formatClock(seconds)}
      </motion.div>
      {paused && (
        <div className="paused-badge absolute bottom-1 text-base font-bold text-amber-100/80 sm:text-lg">
          已暂停
        </div>
      )}
    </div>
  );
}

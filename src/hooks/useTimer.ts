import { useEffect, useRef } from "react";
import { useTournamentStore } from "@/store/tournament";

/**
 * 无漂移计时引擎
 *
 * 使用 requestAnimationFrame 每帧调用 store.tick():
 *   - tick 内部依据 levelEndsAt(绝对时间戳)计算剩余秒数,天然无漂移;
 *   - 标签页切到后台时 rAF 会暂停,恢复后 tick 会基于真实时间戳一次性校准,
 *     因此即便后台多时也不会走快/走慢。
 *
 * 额外:监听 visibilitychange,标签页可见时立即触发一次校准。
 */
export function useTimer() {
  const tick = useTournamentStore((s) => s.tick);
  const status = useTournamentStore((s) => s.status);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (status !== "running") return;

    const loop = () => {
      tick();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, tick]);
}

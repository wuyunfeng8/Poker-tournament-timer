import { useEffect, useRef } from "react";

/** Sentinel 的最小子集(避免与 lib.dom 内置 WakeLockSentinel 类型冲突) */
interface SentinelLike {
  released: boolean;
  release(): Promise<void>;
}

/** WakeLock API 的最小子集,通过类型断言访问以兼容不支持的浏览器 */
interface WakeLockApi {
  request(type: "screen"): Promise<SentinelLike>;
}

function getWakeLock(): WakeLockApi | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { wakeLock?: WakeLockApi };
  return nav.wakeLock ?? null;
}

/**
 * 防息屏锁 —— 在比赛运行时请求屏幕唤醒锁,避免投影/展示时屏幕自动熄灭。
 * 支持的浏览器(Chrome/Edge/Safari 16.4+)生效,不支持的静默降级。
 */
export function useWakeLock(active: boolean) {
  const sentinelRef = useRef<SentinelLike | null>(null);

  useEffect(() => {
    const wakeLock = getWakeLock();
    if (!wakeLock) return;

    let cancelled = false;

    const acquire = async () => {
      try {
        const sentinel = await wakeLock.request("screen");
        if (cancelled) {
          void sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
      } catch {
        // 用户拒绝或不允许时静默忽略
      }
    };

    const release = () => {
      if (sentinelRef.current) {
        void sentinelRef.current.release();
        sentinelRef.current = null;
      }
    };

    if (active) {
      void acquire();
    } else {
      release();
    }

    // 页面重新可见后重新获取(切后台会自动释放)
    const onVisible = () => {
      if (document.visibilityState === "visible" && active && !sentinelRef.current) {
        void acquire();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      release();
    };
  }, [active]);
}

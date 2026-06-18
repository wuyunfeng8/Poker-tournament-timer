import { useEffect, useRef, useState } from "react";
import { useTournamentStore } from "@/store/tournament";
import { useTimer } from "@/hooks/useTimer";
import { useTvRemoteControls } from "@/hooks/useTvRemoteControls";
import { useWakeLock } from "@/hooks/useWakeLock";
import { playSound } from "@/hooks/useAudio";

import { SettingsBar } from "@/components/SettingsBar";
import { MainDisplay } from "@/components/MainDisplay";
import { TvApp, isTvMode } from "@/components/TvApp";
import { ConfigPanel } from "@/components/ConfigPanel";
import { StructureEditor } from "@/components/StructureEditor";
import { HistoryPanel } from "@/components/HistoryPanel";
import { BreakOverlay } from "@/components/BreakOverlay";
import { LevelUpFlash } from "@/components/LevelUpFlash";
import { Icon } from "@/components/Icon";

export default function App() {
  const tvMode = isTvMode();
  // 启动无漂移计时引擎
  useTimer();
  useTvRemoteControls(tvMode);

  const status = useTournamentStore((s) => s.status);
  const config = useTournamentStore((s) => s.config);
  const soundEnabled = config.soundEnabled;
  const secondsRemaining = useTournamentStore((s) => s.secondsRemaining);
  const currentIndex = useTournamentStore((s) => s.currentIndex);

  // 防息屏:仅在运行时锁定
  useWakeLock(status === "running");

  const [configOpen, setConfigOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // 音效:最后 10 秒嘀声 + 进入 10 秒时一声 warn
  const warnedRef = useRef(false);
  useEffect(() => {
    if (!soundEnabled || status !== "running") {
      warnedRef.current = false;
      return;
    }
    if (secondsRemaining === 10 && !warnedRef.current) {
      warnedRef.current = true;
      playSound("warn");
    }
    if (secondsRemaining < 10 && secondsRemaining > 0) {
      playSound("tick");
    }
    if (secondsRemaining > 10) warnedRef.current = false;
  }, [secondsRemaining, status, soundEnabled]);

  // 升级提示音:监听级别变化(跳过 idle)
  const lastIndexRef = useRef(currentIndex);
  useEffect(() => {
    if (status === "idle") return;
    if (currentIndex !== lastIndexRef.current) {
      lastIndexRef.current = currentIndex;
      if (soundEnabled) playSound("levelUp");
    }
  }, [currentIndex, status, soundEnabled]);

  if (tvMode) {
    return <TvApp />;
  }

  return (
    <div className="app-shell mx-auto flex min-h-full max-w-[1560px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
      <SettingsBar
        onOpenConfig={() => setConfigOpen(true)}
        onOpenEditor={() => setEditorOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      {status === "idle" ? (
        <StartGuide onOpenConfig={() => setConfigOpen(true)} />
      ) : (
        <MainDisplay />
      )}

      {status === "finished" && <FinishedBanner />}

      {/* 全屏覆盖层 */}
      <BreakOverlay />
      <LevelUpFlash />

      {/* 抽屉面板 */}
      <ConfigPanel open={configOpen} onClose={() => setConfigOpen(false)} />
      <StructureEditor open={editorOpen} onClose={() => setEditorOpen(false)} />
      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} />

      <footer className="mt-auto pt-3 text-center text-xs text-white/35">
        德州扑克锦标赛计时器 · 刷新页面自动恢复进度
      </footer>
    </div>
  );
}

/** 比赛未开始时的引导卡片 */
function StartGuide({ onOpenConfig }: { onOpenConfig: () => void }) {
  const config = useTournamentStore((s) => s.config);
  const start = useTournamentStore((s) => s.start);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const setCurrentIndex = useTournamentStore((s) => s.setCurrentIndex);
  const current = config.blinds[currentIndex];

  return (
    <section className="panel start-panel mx-auto flex w-full max-w-5xl flex-col items-center gap-7 p-7 text-center sm:p-10 lg:p-12">
      <div className="brand-mark h-14 w-14">
        <Icon name="spade" size={30} />
      </div>

      <div>
        <h1 className="text-4xl font-black text-amber-50 sm:text-5xl lg:text-6xl">
          德州扑克锦标赛
        </h1>
        <p className="mt-3 text-base text-white/58 sm:text-lg">
          选择预设结构或自定义盲注,点击「开始」启动计时器
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-base">
        <span className="chip-label">
          当前结构:{config.structure === "slow" ? "慢赛" : config.structure === "regular" ? "常规" : config.structure === "turbo" ? "快赛" : "超快赛"}
        </span>
        <span className="chip-label">
          共 {config.blinds.length} 级
        </span>
        <span className="chip-label">
          每级 {config.levelDurationMin} 分钟
        </span>
      </div>

      <div className="w-full max-w-xl">
        <label className="mb-3 block text-sm font-medium text-amber-100/70">
          从第几级开始(预览):
        </label>
        <input
          type="range"
          min={0}
          max={Math.max(0, config.blinds.length - 1)}
          value={currentIndex}
          onChange={(e) => setCurrentIndex(Number(e.target.value))}
          className="level-range w-full accent-amber-300"
        />
        {current && (
          <div className="mt-4 font-mono text-3xl font-black text-gold sm:text-4xl">
            第 {current.level} 级 · {current.smallBlind}/{current.bigBlind}
            {current.ante > 0 && ` · 前注 ${current.ante}`}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button className="btn btn-ghost" onClick={onOpenConfig}>
          <Icon name="settings" size={20} />
          配置赛事
        </button>
        <button className="btn btn-primary text-lg" onClick={() => start(config)}>
          <Icon name="play" size={22} />
          开始比赛
        </button>
      </div>
    </section>
  );
}

/** 比赛结束横幅 */
function FinishedBanner() {
  const reset = useTournamentStore((s) => s.reset);
  return (
    <div className="panel mx-auto w-full max-w-3xl p-8 text-center">
      <div className="brand-mark mx-auto h-14 w-14">
        <Icon name="trophy" size={30} />
      </div>
      <h2 className="mt-3 text-2xl font-bold text-amber-50">比赛结束</h2>
      <p className="mt-1 text-white/55">全部级别已完成</p>
      <button className="btn btn-primary mt-5" onClick={reset}>
        <Icon name="reset" size={20} />
        开始新比赛
      </button>
    </div>
  );
}

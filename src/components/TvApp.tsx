import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  STRUCTURE_DESCRIPTIONS,
  STRUCTURE_LABELS,
  buildConfig,
} from "@/config/structures";
import {
  STRUCTURE_PARAMS,
  blindsLabel,
  formatChips,
  generateBlinds,
} from "@/lib/blinds";
import { formatClock } from "@/lib/format";
import { levelTotalSeconds, useTournamentStore } from "@/store/tournament";
import type {
  BlindLevel,
  StructureType,
  TournamentConfig,
} from "@/types/tournament";
import { Icon } from "./Icon";
import { ProgressBar } from "./ProgressBar";

const STRUCTURE_TYPES: StructureType[] = [
  "regular",
  "slow",
  "turbo",
  "superTurbo",
];

type TvView = "setup" | "live" | "structure" | "controls" | "finished";
type TvStyle = CSSProperties & { "--tv-accent"?: string };

export function isTvMode() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("platform") === "tv";
}

export function TvApp() {
  const status = useTournamentStore((s) => s.status);
  const [view, setView] = useState<TvView>(
    status === "idle" ? "setup" : "live",
  );

  useEffect(() => {
    document.body.classList.add("is-tv-app");
    return () => document.body.classList.remove("is-tv-app");
  }, []);

  useEffect(() => {
    if (status === "finished") {
      setView("finished");
      return;
    }
    if (status === "idle") {
      setView("setup");
      return;
    }
    setView((current) =>
      current === "setup" || current === "finished" ? "live" : current,
    );
  }, [status]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      window.dispatchEvent(new Event("tv-focus-refresh"));
    }, 30);
    return () => window.clearTimeout(id);
  }, [status, view]);

  const backToPrimary = () => setView(status === "idle" ? "setup" : "live");

  if (status === "finished" || view === "finished") {
    return <TvFinishedScreen />;
  }

  if (view === "structure") {
    return <TvStructureScreen onBack={backToPrimary} />;
  }

  if (status === "idle") {
    return <TvSetupScreen onOpenStructure={() => setView("structure")} />;
  }

  if (view === "controls") {
    return (
      <TvControlsScreen
        onBack={backToPrimary}
        onOpenStructure={() => setView("structure")}
      />
    );
  }

  return (
    <TvTournamentScreen
      onOpenControls={() => setView("controls")}
      onOpenStructure={() => setView("structure")}
    />
  );
}

function TvSetupScreen({
  onOpenStructure,
}: {
  onOpenStructure: () => void;
}) {
  const config = useTournamentStore((s) => s.config);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const updateConfig = useTournamentStore((s) => s.updateConfig);
  const setCurrentIndex = useTournamentStore((s) => s.setCurrentIndex);
  const start = useTournamentStore((s) => s.start);

  const current = config.blinds[currentIndex];
  const summary = useMemo(() => summarizeStructure(config.blinds), [config.blinds]);
  const style = tvAccentStyle(config.accentColor);

  const applyStructure = (type: StructureType) => {
    updateConfig(
      buildConfig(type, {
        name: config.name,
        accentColor: config.accentColor,
        soundEnabled: config.soundEnabled,
      }),
    );
    setCurrentIndex(0);
  };

  const regenerate = (patch: Partial<TournamentConfig>) => {
    const nextConfig = regenerateWith(config, patch);
    updateConfig(nextConfig);
    setCurrentIndex(Math.min(currentIndex, nextConfig.blinds.length - 1));
  };

  return (
    <main className="tv-shell tv-screen tv-setup-screen" style={style}>
      <TvTopBar
        eyebrow="TV TOURNAMENT CONTROL"
        title={config.name}
        meta={`${STRUCTURE_LABELS[config.structure]} · ${summary.formalCount} 个盲注级别`}
      />

      <section className="tv-setup-layout">
        <div className="tv-feature-panel">
          <div className="tv-brand-row">
            <div className="tv-brand-mark">
              <Icon name="spade" size={44} />
            </div>
            <div>
              <div className="tv-kicker">READY ROOM</div>
              <h1>赛前配置</h1>
            </div>
          </div>

          <div className="tv-current-preview">
            <span>起始级别</span>
            <strong>{current ? `LEVEL ${current.level}` : "LEVEL -"}</strong>
            <em>{current ? levelMainLabel(current) : "无级别"}</em>
          </div>

          <div className="tv-metric-grid">
            <TvMetric label="总时长" value={`${summary.totalMinutes}m`} />
            <TvMetric label="休息" value={`${summary.breakCount}`} />
            <TvMetric label="单级" value={`${config.levelDurationMin}m`} />
          </div>
        </div>

        <div className="tv-config-panel">
          <TvPanelTitle title="赛制模板" />
          <div className="tv-preset-grid">
            {STRUCTURE_TYPES.map((type) => (
              <button
                key={type}
                data-tv-focus
                className={[
                  "tv-button tv-preset-card",
                  config.structure === type ? "tv-button-active" : "",
                ].join(" ")}
                onClick={() => applyStructure(type)}
              >
                <strong>{STRUCTURE_LABELS[type]}</strong>
                <span>{STRUCTURE_DESCRIPTIONS[type]}</span>
              </button>
            ))}
          </div>

          <div className="tv-config-list">
            <TvStepper
              label="起始级别"
              value={current ? `第 ${current.level} 级` : "-"}
              detail={current ? levelMainLabel(current) : ""}
              onDecrease={() => setCurrentIndex(currentIndex - 1)}
              onIncrease={() => setCurrentIndex(currentIndex + 1)}
              disableDecrease={currentIndex <= 0}
              disableIncrease={currentIndex >= config.blinds.length - 1}
            />
            <TvStepper
              label="每级时长"
              value={`${config.levelDurationMin} 分钟`}
              detail="应用到整张盲注表"
              onDecrease={() =>
                regenerate({
                  levelDurationMin: Math.max(1, config.levelDurationMin - 1),
                })
              }
              onIncrease={() =>
                regenerate({
                  levelDurationMin: Math.min(120, config.levelDurationMin + 1),
                })
              }
              disableDecrease={config.levelDurationMin <= 1}
              disableIncrease={config.levelDurationMin >= 120}
            />
            <TvStepper
              label="休息间隔"
              value={config.breakInterval === 0 ? "关闭" : `${config.breakInterval} 级`}
              detail="0 表示不插入休息"
              onDecrease={() =>
                regenerate({
                  breakInterval: Math.max(0, config.breakInterval - 1),
                })
              }
              onIncrease={() =>
                regenerate({
                  breakInterval: Math.min(12, config.breakInterval + 1),
                })
              }
              disableDecrease={config.breakInterval <= 0}
              disableIncrease={config.breakInterval >= 12}
            />
            <TvStepper
              label="休息时长"
              value={`${config.breakDurationMin} 分钟`}
              detail="休息级别倒计时"
              onDecrease={() =>
                regenerate({
                  breakDurationMin: Math.max(1, config.breakDurationMin - 1),
                })
              }
              onIncrease={() =>
                regenerate({
                  breakDurationMin: Math.min(60, config.breakDurationMin + 1),
                })
              }
              disableDecrease={config.breakDurationMin <= 1}
              disableIncrease={config.breakDurationMin >= 60}
            />
          </div>

          <div className="tv-action-row tv-action-row-setup">
            <button
              data-tv-focus
              data-tv-default
              className="tv-button tv-primary-action"
              onClick={() => start(config)}
            >
              <Icon name="play" size={30} />
              开始比赛
            </button>
            <button
              data-tv-focus
              className="tv-button tv-muted-action"
              onClick={onOpenStructure}
            >
              <Icon name="list" size={28} />
              盲注结构
            </button>
            <button
              data-tv-focus
              className="tv-button tv-muted-action"
              onClick={() => updateConfig({ soundEnabled: !config.soundEnabled })}
            >
              <Icon name={config.soundEnabled ? "volume" : "mute"} size={28} />
              {config.soundEnabled ? "音效开" : "音效关"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function TvTournamentScreen({
  onOpenControls,
  onOpenStructure,
}: {
  onOpenControls: () => void;
  onOpenStructure: () => void;
}) {
  const config = useTournamentStore((s) => s.config);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const secondsRemaining = useTournamentStore((s) => s.secondsRemaining);
  const status = useTournamentStore((s) => s.status);
  const toggle = useTournamentStore((s) => s.toggle);
  const skipLevel = useTournamentStore((s) => s.skipLevel);

  const current = config.blinds[currentIndex];
  const next = config.blinds[currentIndex + 1];
  const total = levelTotalSeconds(current);
  const progress = total > 0 ? 1 - secondsRemaining / total : 0;
  const isBreak = !!current?.isBreak;
  const canSkip = currentIndex < config.blinds.length - 1;
  const style = tvAccentStyle(config.accentColor);

  return (
    <main className="tv-shell tv-screen tv-live-screen" style={style}>
      <TvTopBar
        eyebrow={isBreak ? "BREAK TIME" : `LEVEL ${current?.level ?? "-"}`}
        title={config.name}
        meta={status === "paused" ? "已暂停" : isBreak ? "休息中" : "比赛进行中"}
      />

      <section className="tv-live-layout">
        <div className={["tv-timer-stage", isBreak ? "tv-timer-stage-break" : ""].join(" ")}>
          <div className="tv-status-strip">
            <span>{isBreak ? "休息倒计时" : "当前级别倒计时"}</span>
            <strong>{status === "paused" ? "PAUSED" : "LIVE"}</strong>
          </div>
          <div
            className={[
              "tv-time-value",
              secondsRemaining <= 10 && status === "running"
                ? "tv-time-danger"
                : "",
            ].join(" ")}
          >
            {formatClock(secondsRemaining)}
          </div>
          <div className="tv-progress-wide">
            <ProgressBar progress={progress} accent={config.accentColor} />
          </div>
        </div>

        <aside className="tv-live-side">
          <TvBlindPanel title={isBreak ? "当前休息" : "当前盲注"} level={current} strong />
          <TvBlindPanel title="下一级" level={next} />
        </aside>
      </section>

      <section className="tv-action-dock">
        <button
          data-tv-focus
          data-tv-default
          className="tv-button tv-primary-action"
          onClick={toggle}
        >
          <Icon name={status === "running" ? "pause" : "play"} size={30} />
          {status === "running" ? "暂停" : "继续"}
        </button>
        <button
          data-tv-focus
          className="tv-button tv-muted-action"
          disabled={!canSkip}
          onClick={skipLevel}
        >
          <Icon name="skip" size={28} />
          下一级
        </button>
        <button
          data-tv-focus
          className="tv-button tv-muted-action"
          onClick={onOpenStructure}
        >
          <Icon name="list" size={28} />
          盲注
        </button>
        <button
          data-tv-focus
          className="tv-button tv-muted-action"
          onClick={onOpenControls}
        >
          <Icon name="settings" size={28} />
          控制台
        </button>
      </section>
    </main>
  );
}

function TvControlsScreen({
  onBack,
  onOpenStructure,
}: {
  onBack: () => void;
  onOpenStructure: () => void;
}) {
  const config = useTournamentStore((s) => s.config);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const secondsRemaining = useTournamentStore((s) => s.secondsRemaining);
  const status = useTournamentStore((s) => s.status);
  const toggle = useTournamentStore((s) => s.toggle);
  const skipLevel = useTournamentStore((s) => s.skipLevel);
  const reset = useTournamentStore((s) => s.reset);
  const updateConfig = useTournamentStore((s) => s.updateConfig);
  const adjustCurrentSeconds = useTournamentStore((s) => s.adjustCurrentSeconds);

  const current = config.blinds[currentIndex];
  const canSkip = currentIndex < config.blinds.length - 1;

  return (
    <main className="tv-shell tv-screen tv-controls-screen" style={tvAccentStyle(config.accentColor)}>
      <TvTopBar
        eyebrow="RACE CONTROL"
        title="比赛控制台"
        meta={current ? levelMainLabel(current) : config.name}
        rightSlot={
          <button
            data-tv-focus
            data-tv-back
            className="tv-button tv-compact-button tv-muted-action"
            onClick={onBack}
          >
            <Icon name="chevronLeft" size={26} />
            返回
          </button>
        }
      />

      <section className="tv-controls-layout">
        <div className="tv-control-hero">
          <span>当前剩余</span>
          <strong>{formatClock(secondsRemaining)}</strong>
          <em>{status === "paused" ? "PAUSED" : "LIVE"}</em>
        </div>

        <div className="tv-control-grid">
          <button
            data-tv-focus
            data-tv-default
            className="tv-button tv-control-tile tv-primary-action"
            onClick={toggle}
          >
            <Icon name={status === "running" ? "pause" : "play"} size={32} />
            {status === "running" ? "暂停" : "继续"}
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            disabled={!canSkip}
            onClick={skipLevel}
          >
            <Icon name="skip" size={30} />
            下一级
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            onClick={() => adjustCurrentSeconds(-60)}
          >
            <Icon name="minus" size={30} />
            减 1 分钟
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            onClick={() => adjustCurrentSeconds(60)}
          >
            <Icon name="plus" size={30} />
            加 1 分钟
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            onClick={() => adjustCurrentSeconds(-300)}
          >
            <Icon name="minus" size={30} />
            减 5 分钟
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            onClick={() => adjustCurrentSeconds(300)}
          >
            <Icon name="plus" size={30} />
            加 5 分钟
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            onClick={onOpenStructure}
          >
            <Icon name="list" size={30} />
            盲注结构
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-muted-action"
            onClick={() => updateConfig({ soundEnabled: !config.soundEnabled })}
          >
            <Icon name={config.soundEnabled ? "volume" : "mute"} size={30} />
            {config.soundEnabled ? "音效开" : "音效关"}
          </button>
          <button
            data-tv-focus
            className="tv-button tv-control-tile tv-danger-action"
            onClick={reset}
          >
            <Icon name="reset" size={30} />
            重置比赛
          </button>
        </div>
      </section>
    </main>
  );
}

function TvStructureScreen({ onBack }: { onBack: () => void }) {
  const config = useTournamentStore((s) => s.config);
  const status = useTournamentStore((s) => s.status);
  const currentIndex = useTournamentStore((s) => s.currentIndex);
  const setCurrentIndex = useTournamentStore((s) => s.setCurrentIndex);
  const jumpToLevel = useTournamentStore((s) => s.jumpToLevel);

  const selectLevel = (index: number) => {
    if (status === "idle") {
      setCurrentIndex(index);
      return;
    }
    jumpToLevel(index);
    onBack();
  };

  return (
    <main className="tv-shell tv-screen tv-structure-screen" style={tvAccentStyle(config.accentColor)}>
      <TvTopBar
        eyebrow="BLIND STRUCTURE"
        title="盲注结构"
        meta={`${STRUCTURE_LABELS[config.structure]} · ${config.blinds.length} 个显示级别`}
        rightSlot={
          <button
            data-tv-focus
            data-tv-back
            className="tv-button tv-compact-button tv-muted-action"
            onClick={onBack}
          >
            <Icon name="chevronLeft" size={26} />
            返回
          </button>
        }
      />

      <section className="tv-structure-list">
        {config.blinds.map((level, index) => {
          const active = index === currentIndex;
          return (
            <button
              key={`${level.level}-${index}`}
              data-tv-focus
              data-tv-default={active ? true : undefined}
              className={[
                "tv-structure-row",
                active ? "tv-structure-row-active" : "",
                level.isBreak ? "tv-structure-row-break" : "",
              ].join(" ")}
              onClick={() => selectLevel(index)}
            >
              <span className="tv-structure-index">
                {level.isBreak ? "休" : level.level}
              </span>
              <span className="tv-structure-main">
                <strong>{levelMainLabel(level)}</strong>
                <em>
                  {level.isBreak
                    ? `休息 ${level.durationMin} 分钟`
                    : `ANTE ${level.ante > 0 ? formatChips(level.ante) : "无"}`}
                </em>
              </span>
              <span className="tv-structure-duration">{level.durationMin} MIN</span>
            </button>
          );
        })}
      </section>
    </main>
  );
}

function TvFinishedScreen() {
  const reset = useTournamentStore((s) => s.reset);
  const config = useTournamentStore((s) => s.config);

  return (
    <main className="tv-shell tv-screen tv-finished-screen" style={tvAccentStyle(config.accentColor)}>
      <div className="tv-finished-card">
        <div className="tv-brand-mark">
          <Icon name="trophy" size={48} />
        </div>
        <div className="tv-kicker">TOURNAMENT COMPLETE</div>
        <h1>比赛结束</h1>
        <button
          data-tv-focus
          data-tv-default
          className="tv-button tv-primary-action"
          onClick={reset}
        >
          <Icon name="reset" size={30} />
          新比赛
        </button>
      </div>
    </main>
  );
}

function TvTopBar({
  eyebrow,
  title,
  meta,
  rightSlot,
}: {
  eyebrow: string;
  title: string;
  meta: string;
  rightSlot?: ReactNode;
}) {
  return (
    <header className="tv-topbar">
      <div>
        <div className="tv-kicker">{eyebrow}</div>
        <h2>{title}</h2>
      </div>
      <div className="tv-topbar-right">
        <span>{meta}</span>
        {rightSlot}
      </div>
    </header>
  );
}

function TvPanelTitle({ title }: { title: string }) {
  return <div className="tv-panel-title">{title}</div>;
}

function TvMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="tv-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TvStepper({
  label,
  value,
  detail,
  onDecrease,
  onIncrease,
  disableDecrease,
  disableIncrease,
}: {
  label: string;
  value: string;
  detail: string;
  onDecrease: () => void;
  onIncrease: () => void;
  disableDecrease?: boolean;
  disableIncrease?: boolean;
}) {
  return (
    <div className="tv-stepper-card">
      <div className="tv-stepper-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <em>{detail}</em>
      </div>
      <div className="tv-stepper-controls">
        <button
          data-tv-focus
          className="tv-button tv-square-button tv-muted-action"
          disabled={disableDecrease}
          onClick={onDecrease}
        >
          <Icon name="chevronLeft" size={30} />
        </button>
        <button
          data-tv-focus
          className="tv-button tv-square-button tv-muted-action"
          disabled={disableIncrease}
          onClick={onIncrease}
        >
          <Icon name="chevronRight" size={30} />
        </button>
      </div>
    </div>
  );
}

function TvBlindPanel({
  title,
  level,
  strong = false,
}: {
  title: string;
  level: BlindLevel | undefined;
  strong?: boolean;
}) {
  if (!level) {
    return (
      <div className="tv-blind-panel">
        <span>{title}</span>
        <strong>已结束</strong>
      </div>
    );
  }

  return (
    <div
      className={[
        "tv-blind-panel",
        strong ? "tv-blind-panel-strong" : "",
        level.isBreak ? "tv-blind-panel-break" : "",
      ].join(" ")}
    >
      <span>{title}</span>
      <strong>{levelMainLabel(level)}</strong>
      <em>
        {level.isBreak
          ? `${level.durationMin} 分钟`
          : `ANTE ${level.ante > 0 ? formatChips(level.ante) : "无"}`}
      </em>
    </div>
  );
}

function regenerateWith(
  config: TournamentConfig,
  patch: Partial<TournamentConfig>,
): TournamentConfig {
  const structure = patch.structure ?? config.structure;
  const merged = { ...config, ...patch, structure };
  const base = STRUCTURE_PARAMS[structure];
  return {
    ...merged,
    blinds: generateBlinds({
      ...base,
      durationMin: merged.levelDurationMin,
      breakInterval: merged.breakInterval,
      breakDurationMin: merged.breakDurationMin,
    }),
  };
}

function summarizeStructure(blinds: BlindLevel[]) {
  return blinds.reduce(
    (acc, level) => {
      acc.totalMinutes += level.durationMin;
      if (level.isBreak) {
        acc.breakCount += 1;
      } else {
        acc.formalCount += 1;
      }
      return acc;
    },
    { formalCount: 0, breakCount: 0, totalMinutes: 0 },
  );
}

function levelMainLabel(level: BlindLevel) {
  if (level.isBreak) return "休息时间";
  return blindsLabel(level);
}

function tvAccentStyle(accentColor: string): TvStyle {
  return { "--tv-accent": accentColor };
}

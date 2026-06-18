import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  BlindLevel,
  TournamentConfig,
  TournamentState,
} from "@/types/tournament";
import { buildConfig } from "@/config/structures";
import { repairBlindProgression } from "@/lib/blinds";

const STORAGE_KEY = "poker-clock-state";
const STRUCTURE_TYPES = ["slow", "regular", "turbo", "superTurbo"] as const;

function isStructureType(value: unknown): value is TournamentConfig["structure"] {
  return (
    typeof value === "string" &&
    STRUCTURE_TYPES.includes(value as TournamentConfig["structure"])
  );
}

function toSafeInteger(value: unknown, fallback: number, min = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.round(n));
}

function sanitizeBlinds(
  value: unknown,
  fallback: BlindLevel[],
): BlindLevel[] {
  if (!Array.isArray(value) || value.length === 0) {
    return fallback.map((level) => ({ ...level }));
  }

  const safe = value
    .filter((level): level is Partial<BlindLevel> => {
      return level != null && typeof level === "object";
    })
    .map((level, index) => {
      const smallBlind = toSafeInteger(level.smallBlind, 25);
      const bigBlind = toSafeInteger(level.bigBlind, smallBlind * 2);
      return {
        level: index + 1,
        smallBlind,
        bigBlind,
        ante: toSafeInteger(level.ante, 0),
        durationMin: toSafeInteger(level.durationMin, 1, 1),
        ...(level.isBreak ? { isBreak: true } : {}),
      };
    });

  return safe.length > 0
    ? repairBlindProgression(safe)
    : fallback.map((level) => ({ ...level }));
}

function normalizeConfig(value: unknown): TournamentConfig {
  const candidate =
    value != null && typeof value === "object"
      ? (value as Partial<TournamentConfig>)
      : {};
  const structure = isStructureType(candidate.structure)
    ? candidate.structure
    : "regular";
  const base = buildConfig(structure);
  return {
    ...base,
    name: typeof candidate.name === "string" ? candidate.name : base.name,
    structure,
    levelDurationMin: toSafeInteger(
      candidate.levelDurationMin,
      base.levelDurationMin,
      1,
    ),
    breakInterval: toSafeInteger(candidate.breakInterval, base.breakInterval),
    breakDurationMin: toSafeInteger(
      candidate.breakDurationMin,
      base.breakDurationMin,
      1,
    ),
    blinds: sanitizeBlinds(candidate.blinds, base.blinds),
    accentColor:
      typeof candidate.accentColor === "string" && candidate.accentColor
        ? candidate.accentColor
        : base.accentColor,
    soundEnabled:
      typeof candidate.soundEnabled === "boolean"
        ? candidate.soundEnabled
        : base.soundEnabled,
  };
}

function clampIndex(index: number, blinds: BlindLevel[]): number {
  return Math.max(0, Math.min(index, Math.max(0, blinds.length - 1)));
}

/** 初始状态 */
function createInitialState(): TournamentState {
  const config = buildConfig("regular");
  return {
    config,
    currentIndex: 0,
    secondsRemaining: config.blinds[0]?.durationMin
      ? config.blinds[0].durationMin * 60
      : 0,
    status: "idle",
    levelEndsAt: null,
    levelStartedAt: null,
    history: [],
    startedAt: null,
  };
}

/**
 * 创建一个新 store 实例所需的全部动作。
 *
 * 设计要点:
 * - 真实倒计时依据 levelEndsAt(绝对时间戳),由 useTimer 钩子驱动刷新 secondsRemaining。
 * - 暂停时清除 levelEndsAt 并保留 secondsRemaining;恢复时重算 levelEndsAt。
 * - 每次进入新级别都重置 levelEndsAt / levelStartedAt,并写一条 history。
 */
interface TournamentActions {
  /** 使用给定配置开启新比赛 */
  start: (config: TournamentConfig) => void;
  /** 暂停 / 恢复切换 */
  toggle: () => void;
  /** 跳过当前级别(进入下一级或结束休息) */
  skipLevel: () => void;
  /** 重置到初始状态(保留配置) */
  reset: () => void;
  /** 由计时引擎调用:把当前剩余秒数同步进状态,并在归零时晋级 */
  tick: () => void;
  /** 更新配置(若切换了结构会重新生成盲注) */
  updateConfig: (patch: Partial<TournamentConfig>) => void;
  /** 替换整张盲注表(编辑器用) */
  setBlinds: (blinds: BlindLevel[]) => void;
  /** 仅在未开始时,直接重设当前级别索引(预览用) */
  setCurrentIndex: (index: number) => void;
  /** 比赛中微调当前级别剩余时间 */
  adjustCurrentSeconds: (deltaSeconds: number) => void;
  /** 跳转到指定级别,电视端盲注结构页使用 */
  jumpToLevel: (index: number) => void;
}

export type TournamentStore = TournamentState & TournamentActions;

/** 当前级别的总秒数 */
export function levelTotalSeconds(level: BlindLevel | undefined): number {
  return (level?.durationMin ?? 0) * 60;
}

/** 进入指定索引的级别,并初始化其时间戳 */
function enterLevel(
  state: TournamentState,
  nextIndex: number,
  now: number,
): Partial<TournamentState> {
  const level = state.config.blinds[nextIndex];
  const total = levelTotalSeconds(level);
  return {
    currentIndex: nextIndex,
    secondsRemaining: total,
    levelStartedAt: now,
    levelEndsAt: now + total * 1000,
  };
}

/** 将刚结束的当前级别写入历史 */
function pushHistory(state: TournamentState, now: number): LevelHistoryLike[] {
  const current = state.config.blinds[state.currentIndex];
  if (!current || state.levelStartedAt == null) return state.history;
  const entry: LevelHistoryLike = {
    level: current.level,
    smallBlind: current.smallBlind,
    bigBlind: current.bigBlind,
    ante: current.ante,
    isBreak: !!current.isBreak,
    startedAt: state.levelStartedAt,
    endedAt: now,
    actualSeconds: Math.round((now - state.levelStartedAt) / 1000),
  };
  return [...state.history, entry];
}

type LevelHistoryLike = TournamentState["history"][number];

export const useTournamentStore = create<TournamentStore>()(
  persist(
    (set, get) => ({
      ...createInitialState(),

      start: (config) => {
        const now = Date.now();
        const safeConfig = normalizeConfig(config);
        const previous = get();
        const initialIndex =
          previous.status === "idle"
            ? clampIndex(previous.currentIndex, safeConfig.blinds)
            : 0;
        const first = safeConfig.blinds[initialIndex];
        const total = levelTotalSeconds(first);
        set({
          config: safeConfig,
          currentIndex: initialIndex,
          secondsRemaining: total,
          status: "running",
          levelStartedAt: now,
          levelEndsAt: now + total * 1000,
          history: [],
          startedAt: now,
        });
      },

      toggle: () => {
        const s = get();
        if (s.status === "idle" || s.status === "finished") return;
        if (s.status === "running") {
          // 暂停:冻结剩余秒数,清除结束时间戳
          set({ status: "paused", levelEndsAt: null });
        } else {
          // 恢复:按当前剩余秒数重算结束时间戳
          const now = Date.now();
          const remainingMs = Math.max(0, s.secondsRemaining) * 1000;
          set({
            status: "running",
            levelEndsAt: now + remainingMs,
          });
        }
      },

      skipLevel: () => {
        const s = get();
        const now = Date.now();
        const nextIndex = s.currentIndex + 1;
        const isLast = nextIndex >= s.config.blinds.length;

        // 写入当前级别历史
        const history = pushHistory(s, now);

        if (isLast) {
          set({
            status: "finished",
            levelEndsAt: null,
            history,
            secondsRemaining: 0,
          });
          return;
        }
        set({
          ...enterLevel(s, nextIndex, now),
          history,
          status: "running",
        });
      },

      tick: () => {
        const s = get();
        if (s.status !== "running" || s.levelEndsAt == null) return;
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((s.levelEndsAt - now) / 1000));
        if (remaining > 0) {
          // 仅在值变化时更新,避免无谓渲染
          if (remaining !== s.secondsRemaining) {
            set({ secondsRemaining: remaining });
          }
          return;
        }
        // 归零 → 自动晋级
        const nextIndex = s.currentIndex + 1;
        const history = pushHistory(s, now);
        if (nextIndex >= s.config.blinds.length) {
          set({
            status: "finished",
            secondsRemaining: 0,
            levelEndsAt: null,
            history,
          });
          return;
        }
        set({
          ...enterLevel(s, nextIndex, now),
          history,
          status: "running",
        });
      },

      updateConfig: (patch) => {
        set((s) => {
          const nextConfig = normalizeConfig({ ...s.config, ...patch });
          if (s.status !== "idle") {
            return { config: nextConfig };
          }

          const currentIndex = clampIndex(s.currentIndex, nextConfig.blinds);
          return {
            config: nextConfig,
            currentIndex,
            secondsRemaining: levelTotalSeconds(nextConfig.blinds[currentIndex]),
          };
        });
      },

      setBlinds: (blinds) => {
        set((s) => {
          if (s.status !== "idle") return {};
          const safeBlinds = sanitizeBlinds(blinds, s.config.blinds);
          const currentIndex = clampIndex(s.currentIndex, safeBlinds);
          return {
            config: { ...s.config, blinds: safeBlinds },
            currentIndex,
            secondsRemaining: levelTotalSeconds(safeBlinds[currentIndex]),
          };
        });
      },

      setCurrentIndex: (index) => {
        const s = get();
        if (s.status !== "idle") return;
        const clamped = clampIndex(index, s.config.blinds);
        set({
          currentIndex: clamped,
          secondsRemaining: levelTotalSeconds(s.config.blinds[clamped]),
        });
      },

      adjustCurrentSeconds: (deltaSeconds) => {
        const s = get();
        if (s.status === "idle" || s.status === "finished") return;
        const nextSeconds = Math.max(
          1,
          s.secondsRemaining + Math.round(deltaSeconds),
        );
        set({
          secondsRemaining: nextSeconds,
          levelEndsAt:
            s.status === "running" ? Date.now() + nextSeconds * 1000 : null,
        });
      },

      jumpToLevel: (index) => {
        const s = get();
        const clamped = clampIndex(index, s.config.blinds);

        if (s.status === "idle") {
          set({
            currentIndex: clamped,
            secondsRemaining: levelTotalSeconds(s.config.blinds[clamped]),
          });
          return;
        }

        if (s.status === "finished") return;

        const now = Date.now();
        const nextLevel = s.config.blinds[clamped];
        const total = levelTotalSeconds(nextLevel);
        const wasPaused = s.status === "paused";
        set({
          currentIndex: clamped,
          secondsRemaining: total,
          levelStartedAt: now,
          levelEndsAt: wasPaused ? null : now + total * 1000,
          status: wasPaused ? "paused" : "running",
          history: pushHistory(s, now),
        });
      },

      reset: () => {
        const s = get();
        const config = normalizeConfig(s.config);
        const first = config.blinds[0];
        // 保留用户配置(盲注、主题等),只重置运行态
        set({
          config,
          currentIndex: 0,
          secondsRemaining: levelTotalSeconds(first),
          status: "idle",
          levelEndsAt: null,
          levelStartedAt: null,
          history: [],
          startedAt: null,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      // 仅持久化数据字段,不持久化动作
      partialize: (s) => ({
        config: s.config,
        currentIndex: s.currentIndex,
        secondsRemaining: s.secondsRemaining,
        status: s.status,
        levelEndsAt: s.levelEndsAt,
        levelStartedAt: s.levelStartedAt,
        history: s.history,
        startedAt: s.startedAt,
      }),
      // 恢复时校正:若曾处于 running,则以 levelEndsAt 为准重算 secondsRemaining
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<TournamentState>;
        const base = createInitialState();
        const config = normalizeConfig(p.config ?? base.config);
        const status =
          p.status === "idle" ||
          p.status === "running" ||
          p.status === "paused" ||
          p.status === "finished"
            ? p.status
            : base.status;
        const currentIndex = clampIndex(
          toSafeInteger(p.currentIndex, base.currentIndex),
          config.blinds,
        );
        const merged: TournamentState = {
          ...base,
          ...p,
          config,
          status,
          currentIndex,
          secondsRemaining: toSafeInteger(
            p.secondsRemaining,
            levelTotalSeconds(config.blinds[currentIndex]),
          ),
          history: Array.isArray(p.history) ? p.history : [],
          startedAt:
            typeof p.startedAt === "number" && Number.isFinite(p.startedAt)
              ? p.startedAt
              : null,
          levelStartedAt:
            typeof p.levelStartedAt === "number" &&
            Number.isFinite(p.levelStartedAt)
              ? p.levelStartedAt
              : null,
          levelEndsAt:
            typeof p.levelEndsAt === "number" && Number.isFinite(p.levelEndsAt)
              ? p.levelEndsAt
              : null,
        };
        if (merged.status === "running" && merged.levelEndsAt != null) {
          merged.secondsRemaining = Math.max(
            0,
            Math.ceil((merged.levelEndsAt - Date.now()) / 1000),
          );
          // 若级别早已结束,退回 paused 让用户手动确认/续算,避免静默连跳多级
          if (merged.secondsRemaining <= 0) {
            merged.secondsRemaining = 0;
            merged.status = "paused";
            merged.levelEndsAt = null;
          }
        } else if (merged.status === "running") {
          // levelEndsAt 丢失,降级为暂停
          merged.status = "paused";
        } else if (merged.status === "idle") {
          merged.secondsRemaining = levelTotalSeconds(config.blinds[currentIndex]);
        }
        // persist 的 custom merge 必须保留 current 中的动作函数。
        return { ...current, ...merged } as TournamentStore;
      },
    },
  ),
);

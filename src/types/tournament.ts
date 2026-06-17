/**
 * 核心数据模型 —— 德州扑克锦标赛计时器
 */

/** 单个盲注级别 */
export interface BlindLevel {
  /** 级别序号(休息级别也占用序号,用于展示) */
  level: number;
  smallBlind: number;
  bigBlind: number;
  /** 前注;休息级别为 0 */
  ante: number;
  /** 该级别时长(分钟);休息级别为休息时长 */
  durationMin: number;
  /** 是否为休息级别 */
  isBreak?: boolean;
}

/** 预设结构类型 */
export type StructureType = "slow" | "regular" | "turbo" | "superTurbo";

/** 计时器状态 */
export type TimerStatus = "idle" | "running" | "paused" | "finished";

/** 锦标赛配置(可由用户调整) */
export interface TournamentConfig {
  /** 比赛名称 */
  name: string;
  /** 预设结构类型(仅作标识,实际盲注取自 blinds) */
  structure: StructureType;
  /** 单级时长(分钟) —— 仅用于生成结构,编辑后以每级 durationMin 为准 */
  levelDurationMin: number;
  /** 每几级一次休息 */
  breakInterval: number;
  /** 休息时长(分钟) */
  breakDurationMin: number;
  /** 实际使用的盲注结构(可被编辑器覆盖) */
  blinds: BlindLevel[];
  /** 主题色(十六进制) */
  accentColor: string;
  /** 是否开启音效 */
  soundEnabled: boolean;
}

/** 单个级别的运行历史 */
export interface LevelHistory {
  level: number;
  smallBlind: number;
  bigBlind: number;
  ante: number;
  isBreak: boolean;
  /** 实际开始时间戳(ms) */
  startedAt: number;
  /** 实际结束时间戳(ms) */
  endedAt: number;
  /** 实际耗时(秒) */
  actualSeconds: number;
}

/** 完整锦标赛运行状态 */
export interface TournamentState {
  config: TournamentConfig;
  /** 当前级别在 blinds[] 中的索引 */
  currentIndex: number;
  /** 当前级别剩余秒数(展示用,真实计算依据 levelEndsAt) */
  secondsRemaining: number;
  status: TimerStatus;
  /** 当前级别结束的绝对时间戳(ms) —— 无漂移计时的关键 */
  levelEndsAt: number | null;
  /** 当前级别开始的绝对时间戳(ms) */
  levelStartedAt: number | null;
  history: LevelHistory[];
  /** 比赛首次开始时间戳(ms) */
  startedAt: number | null;
}

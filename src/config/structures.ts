import type { BlindLevel, StructureType, TournamentConfig } from "@/types/tournament";
import { STRUCTURE_PARAMS, generateStructure } from "@/lib/blinds";

/** 预设结构的中文名称 */
export const STRUCTURE_LABELS: Record<StructureType, string> = {
  slow: "慢赛",
  regular: "常规",
  turbo: "快赛",
  superTurbo: "超快赛",
};

/** 预设结构的一句话描述 */
export const STRUCTURE_DESCRIPTIONS: Record<StructureType, string> = {
  slow: "20 级 · 20 分钟/级 · 适合大型俱乐部赛",
  regular: "20 级 · 15 分钟/级 · 标准线下赛(默认)",
  turbo: "15 级 · 10 分钟/级 · 快节奏",
  superTurbo: "12 级 · 5 分钟/级 · 娱乐速战",
};

/** 预设主题色 */
export interface ThemeOption {
  name: string;
  color: string;
}

export const THEME_COLORS: ThemeOption[] = [
  { name: "经典金", color: "#d4af37" },
  { name: "翡翠绿", color: "#10b981" },
  { name: "皇家蓝", color: "#3b82f6" },
  { name: "烈焰红", color: "#ef4444" },
  { name: "紫罗兰", color: "#a855f7" },
  { name: "琥珀橙", color: "#f59e0b" },
  { name: "青蓝", color: "#06b6d4" },
  { name: "玫瑰粉", color: "#ec4899" },
];

/** 默认主题色 */
export const DEFAULT_ACCENT = "#d4af37";

/** 根据预设结构类型构建完整配置 */
export function buildConfig(
  type: StructureType = "regular",
  overrides: Partial<TournamentConfig> = {},
): TournamentConfig {
  const params = STRUCTURE_PARAMS[type];
  return {
    name: overrides.name ?? "德州扑克锦标赛",
    structure: type,
    levelDurationMin: params.durationMin,
    breakInterval: params.breakInterval,
    breakDurationMin: params.breakDurationMin,
    blinds: overrides.blinds ?? generateStructure(type),
    accentColor: overrides.accentColor ?? DEFAULT_ACCENT,
    soundEnabled: overrides.soundEnabled ?? true,
  };
}

/** 生成默认初始状态所用的盲注结构(常规赛) */
export const DEFAULT_BLINDS: BlindLevel[] = generateStructure("regular");

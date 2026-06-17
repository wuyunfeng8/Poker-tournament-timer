import type { BlindLevel, StructureType } from "@/types/tournament";

/**
 * 盲注递增算法
 *
 * 替代 pomer 的硬编码查表,这里采用「分段平滑曲线」:
 *   - 前期(1-4 级):温和递增,约 ×1.5/级,让低筹码玩家有缓冲
 *   - 中期(5-12 级):标准递增,约 ×1.45/级
 *   - 后期(13+ 级):加速递增,约 ×1.5/级,推向决赛
 *
 * 小盲值取整到「美观」的扑克常规面额(25/50/75/100/150/200/300/400/500/800...),
 * 大盲 = 小盲 ×2,前注从第 5 级起约为大盲的 1/8 并向上取整到 25 的倍数。
 */

/** 扑克常规小盲面额表(覆盖绝大多数线下赛事场景) */
const PRETTY_SMALL_BLINDS = [
  25, 50, 75, 100, 150, 200, 300, 400, 500, 600, 800, 1000, 1500, 2000, 3000,
  4000, 5000, 6000, 8000, 10000, 15000, 20000, 30000, 40000, 50000, 80000,
  100000, 150000, 200000, 300000, 500000, 1000000,
];

/**
 * 根据目标小盲值,从面额表中挑选最接近且不超过 1.15 倍差距的面额,
 * 避免出现 425/850 这种不规整的数字。
 */
function prettify(target: number): number {
  // 若目标本身已是面额之一,直接返回
  if (PRETTY_SMALL_BLINDS.includes(target)) return target;
  // 找不超过 target 的最大面额;若 target 超过表最大值,则用 target 向上取整到 25 倍数
  let chosen = PRETTY_SMALL_BLINDS[0];
  for (const v of PRETTY_SMALL_BLINDS) {
    if (v <= target * 1.15) chosen = v;
  }
  if (target > PRETTY_SMALL_BLINDS[PRETTY_SMALL_BLINDS.length - 1]) {
    return Math.ceil(target / 25) * 25;
  }
  return chosen;
}

/** 各阶段的递增倍率 */
function growthFactor(level: number): number {
  if (level <= 4) return 1.5; // 前期温和
  if (level <= 12) return 1.45; // 中期标准
  return 1.5; // 后期加速
}

/** 第 level 级(从 1 开始)的目标小盲 */
function targetSmallBlind(startSmall: number, level: number): number {
  let v = startSmall;
  for (let i = 2; i <= level; i++) {
    v *= growthFactor(i);
  }
  return v;
}

/** 前注:从第 5 级起,约为大盲的 1/8,向上取整到 25 倍数 */
function anteFor(level: number, bigBlind: number): number {
  if (level < 5) return 0;
  const raw = bigBlind / 8;
  return Math.max(25, Math.ceil(raw / 25) * 25);
}

/** 各预设结构的参数 */
export interface StructureParams {
  startSmallBlind: number;
  levelCount: number;
  durationMin: number;
  breakInterval: number; // 每几级一次休息(0 表示不休息)
  breakDurationMin: number;
}

export const STRUCTURE_PARAMS: Record<StructureType, StructureParams> = {
  slow: {
    startSmallBlind: 25,
    levelCount: 20,
    durationMin: 20,
    breakInterval: 4,
    breakDurationMin: 10,
  },
  regular: {
    startSmallBlind: 25,
    levelCount: 20,
    durationMin: 15,
    breakInterval: 4,
    breakDurationMin: 10,
  },
  turbo: {
    startSmallBlind: 25,
    levelCount: 15,
    durationMin: 10,
    breakInterval: 4,
    breakDurationMin: 5,
  },
  superTurbo: {
    startSmallBlind: 25,
    levelCount: 12,
    durationMin: 5,
    breakInterval: 4,
    breakDurationMin: 5,
  },
};

/**
 * 生成完整的盲注结构(含休息级别)。
 * 休息级别插入在「每 breakInterval 个正式级别之后」,
 * 即第 breakInterval、2*breakInterval ... 级结束后各跟一个休息级。
 */
export function generateBlinds(params: StructureParams): BlindLevel[] {
  const { startSmallBlind, levelCount, durationMin, breakInterval, breakDurationMin } =
    params;

  const result: BlindLevel[] = [];
  let seq = 1; // 连续序号(正式级别 + 休息级别共用)

  for (let lv = 1; lv <= levelCount; lv++) {
    const target = targetSmallBlind(startSmallBlind, lv);
    const small = prettify(target);
    const big = small * 2;
    const ante = anteFor(lv, big);

    result.push({
      level: seq++,
      smallBlind: small,
      bigBlind: big,
      ante,
      durationMin,
    });

    // 在第 breakInterval 的倍数级之后插入休息
    if (breakInterval > 0 && lv % breakInterval === 0) {
      result.push({
        level: seq++,
        smallBlind: small, // 休息级沿用上一级盲注用于展示
        bigBlind: big,
        ante,
        durationMin: breakDurationMin,
        isBreak: true,
      });
    }
  }

  return result;
}

/** 按预设类型生成结构 */
export function generateStructure(type: StructureType): BlindLevel[] {
  return generateBlinds(STRUCTURE_PARAMS[type]);
}

/** 格式化盲注为「25 / 50」的展示字符串 */
export function blindsLabel(level: BlindLevel): string {
  return `${formatChips(level.smallBlind)} / ${formatChips(level.bigBlind)}`;
}

/** 筹码数字格式化:1000 以上用 k */
export function formatChips(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return value.toString();
}

import { Drawer } from "./Drawer";
import { useTournamentStore } from "@/store/tournament";
import {
  STRUCTURE_DESCRIPTIONS,
  STRUCTURE_LABELS,
  THEME_COLORS,
  buildConfig,
} from "@/config/structures";
import { generateBlinds, STRUCTURE_PARAMS } from "@/lib/blinds";
import type { StructureType, TournamentConfig } from "@/types/tournament";
import { Icon } from "./Icon";

interface ConfigPanelProps {
  open: boolean;
  onClose: () => void;
}

const STRUCTURE_TYPES: StructureType[] = ["slow", "regular", "turbo", "superTurbo"];

/** 配置抽屉:比赛名 / 预设结构 / 级别时长 / 休息设置 / 主题色 / 音效 */
export function ConfigPanel({ open, onClose }: ConfigPanelProps) {
  const config = useTournamentStore((s) => s.config);
  const status = useTournamentStore((s) => s.status);
  const start = useTournamentStore((s) => s.start);
  const updateConfig = useTournamentStore((s) => s.updateConfig);

  const editable = status === "idle"; // 比赛进行中不允许改结构,避免逻辑错乱

  /** 选择预设结构:重新生成盲注并写回配置 */
  const applyStructure = (type: StructureType) => {
    if (!editable) return;
    const fresh = buildConfig(type, {
      name: config.name,
      accentColor: config.accentColor,
      soundEnabled: config.soundEnabled,
    });
    updateConfig(fresh);
  };

  /** 直接应用当前编辑的配置并开始/重置 */
  const applyAndStart = () => {
    if (!editable) return;
    start(config);
    onClose();
  };

  return (
    <Drawer open={open} onClose={onClose} title="赛事配置">
      <div className="space-y-7">
        {/* 比赛名称 */}
        <Field label="比赛名称">
          <input
            className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-amber-50 outline-none focus:border-amber-300/50"
            value={config.name}
            disabled={!editable}
            onChange={(e) => updateConfig({ name: e.target.value })}
            placeholder="例如:周五俱乐部赛"
          />
        </Field>

        {/* 预设结构 */}
        <Field label="预设盲注结构">
          <div className="grid grid-cols-2 gap-2">
            {STRUCTURE_TYPES.map((t) => {
              const active = config.structure === t;
              return (
                <button
                  key={t}
                  disabled={!editable}
                  onClick={() => applyStructure(t)}
                  className={[
                    "flex min-h-[5.25rem] flex-col items-center justify-center rounded-lg px-3 py-3 text-center transition-all",
                    active
                      ? "bg-amber-400/[0.14]"
                      : "bg-white/[0.06] hover:bg-white/10",
                    !editable ? "cursor-not-allowed opacity-50" : "",
                  ].join(" ")}
                >
                  <div className="font-semibold text-amber-50">{STRUCTURE_LABELS[t]}</div>
                  <div className="mt-0.5 text-xs text-white/55">
                    {STRUCTURE_DESCRIPTIONS[t]}
                  </div>
                </button>
              );
            })}
          </div>
        </Field>

        {/* 级别时长 / 休息 */}
        <div className="grid grid-cols-2 gap-4">
          <Field label="单级时长(分钟)">
            <NumberInput
              disabled={!editable}
              value={config.levelDurationMin}
              min={1}
              max={120}
              onChange={(v) => updateConfig({ levelDurationMin: v })}
            />
          </Field>
          <Field label="休息间隔(级)">
            <NumberInput
              disabled={!editable}
              value={config.breakInterval}
              min={0}
              max={20}
              onChange={(v) => updateConfig({ breakInterval: v })}
            />
          </Field>
          <Field label="休息时长(分钟)">
            <NumberInput
              disabled={!editable}
              value={config.breakDurationMin}
              min={1}
              max={60}
              onChange={(v) => updateConfig({ breakDurationMin: v })}
            />
          </Field>
        </div>

        {/* 主题色 */}
        <Field label="主题色">
          <div className="flex flex-wrap gap-2">
            {THEME_COLORS.map((opt) => {
              const active = config.accentColor.toLowerCase() === opt.color.toLowerCase();
              return (
                <button
                  key={opt.color}
                  title={opt.name}
                  onClick={() => updateConfig({ accentColor: opt.color })}
                  className={[
                    "h-9 w-9 rounded-full transition-transform",
                    active ? "scale-110" : "hover:scale-105",
                  ].join(" ")}
                  style={{ background: opt.color }}
                />
              );
            })}
          </div>
        </Field>

        {/* 音效开关 */}
        <Field label="音效提醒">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="h-5 w-5 accent-amber-400"
              checked={config.soundEnabled}
              onChange={(e) => updateConfig({ soundEnabled: e.target.checked })}
            />
            <span className="text-amber-50/90">
              最后 10 秒嘀声 + 升级提示音
            </span>
          </label>
        </Field>

        {/* 重新生成当前结构(应用级别时长/休息变化) */}
        {editable && (
          <button
            className="btn btn-ghost w-full"
            onClick={() => {
              const regenerated: TournamentConfig = {
                ...config,
                blinds: regenerateWith(config),
              };
              updateConfig(regenerated);
            }}
          >
            <Icon name="reset" size={19} />
            按当前参数重新生成盲注表
          </button>
        )}

        {!editable && (
          <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200/70">
            比赛进行中无法修改结构,请先重置比赛。
          </p>
        )}

        <button
          className="btn btn-primary w-full text-lg disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!editable}
          onClick={applyAndStart}
        >
          <Icon name="play" size={21} />
          应用并开始
        </button>
      </div>
    </Drawer>
  );
}

/** 按当前 config 参数重新生成盲注(保留结构类型) */
function regenerateWith(config: TournamentConfig) {
  const base = STRUCTURE_PARAMS[config.structure];
  return generateBlinds({
    ...base,
    durationMin: config.levelDurationMin,
    breakInterval: config.breakInterval,
    breakDurationMin: config.breakDurationMin,
  });
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-sm font-medium text-amber-100/80">{label}</div>
      {children}
    </div>
  );
}

function NumberInput({
  value,
  onChange,
  min = 0,
  max = 999,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <input
      type="number"
      disabled={disabled}
      className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-amber-50 outline-none focus:border-amber-300/50 disabled:opacity-50"
      value={value}
      min={min}
      max={max}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, Math.round(v))));
      }}
    />
  );
}

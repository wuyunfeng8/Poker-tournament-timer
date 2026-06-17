import { useEffect, useState } from "react";
import { Drawer } from "./Drawer";
import { useTournamentStore } from "@/store/tournament";
import { blindsLabel } from "@/lib/blinds";
import type { BlindLevel } from "@/types/tournament";
import { Icon } from "./Icon";

interface StructureEditorProps {
  open: boolean;
  onClose: () => void;
}

/** 盲注结构表格编辑器:可逐级修改小盲/大盲/前注/时长,增删级别 */
export function StructureEditor({ open, onClose }: StructureEditorProps) {
  const config = useTournamentStore((s) => s.config);
  const status = useTournamentStore((s) => s.status);
  const setBlinds = useTournamentStore((s) => s.setBlinds);

  const editable = status === "idle";
  const [draft, setDraft] = useState<BlindLevel[]>(config.blinds);

  // 每次打开时同步最新结构
  useEffect(() => {
    if (open) {
      setDraft(config.blinds.map((level) => ({ ...level })));
    }
  }, [config.blinds, open]);

  const update = (index: number, patch: Partial<BlindLevel>) => {
    setDraft((prev) =>
      prev.map((lv, i) => (i === index ? { ...lv, ...patch } : lv)),
    );
  };

  const addLevel = () => {
    setDraft((prev) => {
      const lastNonBreak = [...prev].reverse().find((l) => !l.isBreak);
      const baseSmall = lastNonBreak?.smallBlind ?? 25;
      const small = Math.ceil((baseSmall * 1.5) / 25) * 25;
      const seq = (prev[prev.length - 1]?.level ?? 0) + 1;
      return [
        ...prev,
        {
          level: seq,
          smallBlind: small,
          bigBlind: small * 2,
          ante: 0,
          durationMin: config.levelDurationMin,
        },
      ];
    });
  };

  const removeLevel = (index: number) => {
    setDraft((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const save = () => {
    if (!editable || draft.length === 0) return;
    // 重新编号
    const renumbered = draft.map((lv, i) => ({ ...lv, level: i + 1 }));
    setBlinds(renumbered);
    setDraft(renumbered);
    onClose();
  };

  return (
    <Drawer open={open} onClose={onClose} title="盲注结构编辑">
      {!editable ? (
        <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200/70">
          比赛进行中无法编辑结构,请先重置比赛。
        </p>
      ) : null}

      <div className="space-y-2">
        <div className="grid grid-cols-[2.5rem_1fr_1fr_1fr_4rem_2rem] gap-2 px-1 text-xs font-medium text-amber-100/60">
          <span>#</span>
          <span>小盲</span>
          <span>大盲</span>
          <span>前注</span>
          <span>分钟</span>
          <span />
        </div>

        {draft.map((lv, i) => (
          <div
            key={`${lv.level}-${i}`}
            className={[
              "grid grid-cols-[2.5rem_1fr_1fr_1fr_4rem_2rem] items-center gap-2 rounded-lg px-1 py-1",
              lv.isBreak ? "bg-emerald-500/5" : "bg-white/5",
            ].join(" ")}
          >
            <span className="text-center text-sm text-white/60">{lv.level}</span>
            {lv.isBreak ? (
              <span className="col-span-3 flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-emerald-200">
                <Icon name="break" size={15} />
                休息 · {blindsLabel(lv)}
              </span>
            ) : (
              <>
                <NumCell
                  value={lv.smallBlind}
                  disabled={!editable}
                  onChange={(v) => update(i, { smallBlind: v, bigBlind: v * 2 })}
                />
                <NumCell
                  value={lv.bigBlind}
                  disabled={!editable}
                  onChange={(v) => update(i, { bigBlind: v })}
                />
                <NumCell
                  value={lv.ante}
                  disabled={!editable}
                  onChange={(v) => update(i, { ante: v })}
                />
              </>
            )}
            <NumCell
              value={lv.durationMin}
              disabled={!editable}
              onChange={(v) => update(i, { durationMin: v })}
            />
            <button
              disabled={!editable || draft.length <= 1}
              className="toolbar-button icon-button flex items-center justify-center text-white/45 hover:text-red-300 disabled:opacity-30"
              onClick={() => removeLevel(i)}
              title="删除该级"
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
      </div>

      {editable && (
        <div className="mt-4 flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={addLevel}>
            <Icon name="plus" size={19} />
            添加级别
          </button>
          <button className="btn btn-primary flex-1" onClick={save}>
            <Icon name="check" size={20} />
            保存
          </button>
        </div>
      )}
    </Drawer>
  );
}

function NumCell({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <input
      type="number"
      disabled={disabled}
      className="w-full rounded-md border border-white/10 bg-black/30 px-2 py-1 text-center text-sm text-amber-50 outline-none focus:border-amber-300/50 disabled:opacity-50"
      value={value}
      min={0}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) onChange(Math.max(0, Math.round(v)));
      }}
    />
  );
}

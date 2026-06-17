import { useTournamentStore } from "@/store/tournament";
import { STRUCTURE_LABELS } from "@/config/structures";
import { Icon, type IconName } from "./Icon";

interface SettingsBarProps {
  onOpenConfig: () => void;
  onOpenEditor: () => void;
  onOpenHistory: () => void;
}

/** 顶部工具栏:Logo / 比赛名 / 结构标识 + 三个入口按钮 */
export function SettingsBar({
  onOpenConfig,
  onOpenEditor,
  onOpenHistory,
}: SettingsBarProps) {
  const config = useTournamentStore((s) => s.config);
  const historyLen = useTournamentStore((s) => s.history.length);

  return (
    <header className="top-bar flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div
          className="brand-mark h-11 w-11"
          style={{
            color: config.accentColor,
          }}
        >
          <Icon name="spade" size={27} />
        </div>
        <div>
          <div className="text-lg font-black leading-tight text-amber-50">
            {config.name || "德州扑克锦标赛"}
          </div>
          <div className="text-sm text-white/52">
            {STRUCTURE_LABELS[config.structure]}结构 · {config.blinds.length} 级
          </div>
        </div>
      </div>

      <nav className="flex items-center gap-2">
        <BarButton label="配置" icon="settings" onClick={onOpenConfig} />
        <BarButton label="盲注结构" icon="list" onClick={onOpenEditor} />
        <BarButton
          label="历史"
          icon="history"
          onClick={onOpenHistory}
          badge={historyLen > 0 ? historyLen : undefined}
        />
      </nav>
    </header>
  );
}

function BarButton({
  label,
  icon,
  onClick,
  badge,
}: {
  label: string;
  icon: IconName;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className="toolbar-button relative flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-amber-50/90"
      title={label}
    >
      <Icon name={icon} size={18} />
      <span className="hidden sm:inline">{label}</span>
      {badge != null && (
        <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-amber-300/18 px-1.5 text-xs font-bold text-amber-100">
          {badge}
        </span>
      )}
    </button>
  );
}

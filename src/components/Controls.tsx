import type { TimerStatus } from "@/types/tournament";
import { Icon } from "./Icon";

interface ControlsProps {
  status: TimerStatus;
  canSkip: boolean;
  onToggle: () => void;
  onSkip: () => void;
  onReset: () => void;
}

/** 主控制按钮组:开始/暂停/继续 · 跳级 · 重置 */
export function Controls({ status, canSkip, onToggle, onSkip, onReset }: ControlsProps) {
  const isRunning = status === "running";
  const isFinished = status === "finished";
  const isIdle = status === "idle";

  return (
    <div className="control-deck flex flex-wrap items-center justify-center gap-3">
      <button
        className="btn btn-primary min-w-[158px] text-lg"
        onClick={onToggle}
        disabled={isIdle || isFinished}
        aria-label={isRunning ? "暂停" : "继续"}
      >
        <Icon name={isRunning ? "pause" : "play"} size={22} />
        {isRunning ? "暂停" : "继续"}
      </button>

      <button
        className="btn btn-ghost"
        onClick={onSkip}
        disabled={!canSkip || isIdle}
        title="跳到下一级"
      >
        <Icon name="skip" size={21} />
        跳级
      </button>

      <button
        className="btn btn-danger"
        onClick={onReset}
        title="重置比赛"
      >
        <Icon name="reset" size={20} />
        重置
      </button>
    </div>
  );
}

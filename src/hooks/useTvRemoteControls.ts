import { useEffect } from "react";
import { useTournamentStore } from "@/store/tournament";

const TV_FOCUS_SELECTOR = '[data-tv-focus]:not(:disabled):not([aria-disabled="true"])';
type TvDirection = "up" | "down" | "left" | "right";

function getFocusableControls() {
  return Array.from(document.querySelectorAll<HTMLElement>(TV_FOCUS_SELECTOR)).filter(
    (el) => el.offsetParent !== null,
  );
}

function clearSelectedControls() {
  document
    .querySelectorAll<HTMLElement>("[data-tv-selected]")
    .forEach((el) => el.removeAttribute("data-tv-selected"));
}

function markSelectedControl(control: HTMLElement | undefined) {
  if (!control) return;
  clearSelectedControls();
  control.setAttribute("data-tv-selected", "true");
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
}

function focusDefaultControl() {
  const controls = getFocusableControls();
  if (controls.length === 0) return;

  const active = document.activeElement;
  if (active instanceof HTMLElement && controls.includes(active)) {
    markSelectedControl(active);
    return;
  }

  const preferred = controls.find((el) => el.hasAttribute("data-tv-default"));
  markSelectedControl(preferred ?? controls[0]);
}

function centerOf(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function isInDirection(from: ReturnType<typeof centerOf>, to: ReturnType<typeof centerOf>, direction: TvDirection) {
  if (direction === "up") return to.y < from.y - 8;
  if (direction === "down") return to.y > from.y + 8;
  if (direction === "left") return to.x < from.x - 8;
  return to.x > from.x + 8;
}

function scoreCandidate(from: ReturnType<typeof centerOf>, to: ReturnType<typeof centerOf>, direction: TvDirection) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const primary = direction === "left" || direction === "right" ? Math.abs(dx) : Math.abs(dy);
  const secondary = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
  return primary * 10 + secondary;
}

function moveFocus(direction: TvDirection) {
  const controls = getFocusableControls();
  if (controls.length === 0) return;

  const active = document.activeElement;
  const selected = document.querySelector<HTMLElement>("[data-tv-selected='true']");
  const current =
    selected && controls.includes(selected)
      ? selected
      : active instanceof HTMLElement && controls.includes(active)
        ? active
        : undefined;

  if (!current) {
    markSelectedControl(controls[0]);
    return;
  }

  const from = centerOf(current);
  const next = controls
    .filter((control) => control !== current)
    .map((control) => ({ control, center: centerOf(control) }))
    .filter(({ center }) => isInDirection(from, center, direction))
    .sort((a, b) => scoreCandidate(from, a.center, direction) - scoreCandidate(from, b.center, direction))[0]?.control;

  if (next) {
    markSelectedControl(next);
  }
}

export function useTvRemoteControls(enabled = false) {
  const config = useTournamentStore((s) => s.config);
  const status = useTournamentStore((s) => s.status);
  const start = useTournamentStore((s) => s.start);
  const toggle = useTournamentStore((s) => s.toggle);
  const reset = useTournamentStore((s) => s.reset);

  useEffect(() => {
    if (!enabled) return;

    window.setTimeout(focusDefaultControl, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      const primaryKeys = new Set([
        "Enter",
        " ",
        "Spacebar",
        "MediaPlayPause",
        "Play",
        "Pause",
      ]);

      if (event.key === "ArrowRight") {
        event.preventDefault();
        moveFocus("right");
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        moveFocus("down");
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        moveFocus("left");
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        moveFocus("up");
        return;
      }

      if (primaryKeys.has(event.key) || event.code === "Space") {
        event.preventDefault();
        const selected = document.querySelector<HTMLElement>("[data-tv-selected='true']");
        if (selected && selected.matches(TV_FOCUS_SELECTOR)) {
          selected.click();
          return;
        }

        if (status === "idle") {
          start(config);
        } else if (status === "finished") {
          reset();
        } else {
          toggle();
        }
        return;
      }

      if (event.key === "Escape" || event.key === "Backspace") {
        event.preventDefault();
        const backControl = document.querySelector<HTMLElement>("[data-tv-back]");
        if (backControl) {
          backControl.click();
          return;
        }
        if (status === "running") toggle();
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement && event.target.matches(TV_FOCUS_SELECTOR)) {
        markSelectedControl(event.target);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target instanceof HTMLElement
        ? event.target.closest<HTMLElement>(TV_FOCUS_SELECTOR)
        : null;
      if (target) markSelectedControl(target);
    };

    const onFocusRefresh = () => {
      window.setTimeout(focusDefaultControl, 0);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("tv-focus-refresh", onFocusRefresh);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("tv-focus-refresh", onFocusRefresh);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("pointerdown", onPointerDown);
      clearSelectedControls();
    };
  }, [config, enabled, reset, start, status, toggle]);

  useEffect(() => {
    if (!enabled) return;
    window.setTimeout(focusDefaultControl, 0);
  }, [enabled, status]);
}

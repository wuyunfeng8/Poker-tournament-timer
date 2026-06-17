/**
 * 音效 —— 使用 Web Audio API 程序化合成,无需任何音频素材文件。
 *
 * 提供三种提示音:
 *  - tick:   最后 10 秒每秒一声轻「嘀」
 *  - warn:   进入最后 10 秒时一声提示
 *  - levelUp:升级 / 进入休息时一声上扬「叮」
 */
type SoundName = "tick" | "warn" | "levelUp";

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  // 浏览器要求用户交互后才允许播放,这里在调用时尝试 resume
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(frequency: number, start: number, duration: number, gain = 0.15) {
  const ac = getCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, ac.currentTime + start);
  g.gain.setValueAtTime(0, ac.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ac.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(
    0.0001,
    ac.currentTime + start + duration,
  );
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + duration + 0.02);
}

/** 播放指定提示音 */
export function playSound(name: SoundName) {
  switch (name) {
    case "tick":
      tone(880, 0, 0.08, 0.08);
      break;
    case "warn":
      tone(660, 0, 0.18, 0.12);
      break;
    case "levelUp":
      // 上扬两音:523 → 784
      tone(523.25, 0, 0.16, 0.14);
      tone(783.99, 0.14, 0.32, 0.14);
      break;
  }
}

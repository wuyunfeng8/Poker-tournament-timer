import type { SVGProps } from "react";

export type IconName =
  | "break"
  | "check"
  | "close"
  | "clock"
  | "chevronLeft"
  | "chevronRight"
  | "history"
  | "list"
  | "minus"
  | "mute"
  | "pause"
  | "play"
  | "plus"
  | "reset"
  | "settings"
  | "skip"
  | "spade"
  | "trash"
  | "trophy"
  | "volume";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
  title?: string;
}

const strokePaths: Partial<Record<IconName, string[]>> = {
  break: [
    "M7 8h9v5a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V8Z",
    "M16 10h1.5a2.5 2.5 0 0 1 0 5H16",
    "M6 20h12",
    "M9 4v1.5",
    "M12 3v2.5",
    "M15 4v1.5",
  ],
  check: ["M5 12.5l4 4L19 6.5"],
  chevronLeft: ["M15 6l-6 6 6 6"],
  chevronRight: ["M9 6l6 6-6 6"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3 2"],
  history: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5", "M12 7v5l3 2"],
  list: ["M8 6h12", "M8 12h12", "M8 18h12", "M4 6h.01", "M4 12h.01", "M4 18h.01"],
  minus: ["M5 12h14"],
  mute: ["M11 5 6 9H3v6h3l5 4V5Z", "M19 9l-6 6", "M13 9l6 6"],
  pause: ["M8 6v12", "M16 6v12"],
  play: ["M8 5v14l11-7L8 5Z"],
  plus: ["M12 5v14", "M5 12h14"],
  reset: ["M4 7v5h5", "M5.5 16A7.5 7.5 0 1 0 5 8"],
  settings: [
    "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
    "M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.08a2 2 0 0 1-2.83 2.83l-.08-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 0 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.88.34l-.08.06a2 2 0 0 1-2.83-2.83l.06-.08A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 0 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.08a2 2 0 0 1 2.83-2.83l.08.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 0 1 4 0v.1A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.88-.34l.08-.06a2 2 0 0 1 2.83 2.83l-.06.08A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 0 1 0 4h-.1A1.7 1.7 0 0 0 19.4 15Z",
  ],
  skip: ["M5 5v14l8-7-8-7Z", "M13 5v14l8-7-8-7Z"],
  trash: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 14h10l1-14", "M9 7V4h6v3"],
  trophy: [
    "M8 4h8v4a4 4 0 0 1-8 0V4Z",
    "M8 6H5a2 2 0 0 0 2 4h1",
    "M16 6h3a2 2 0 0 1-2 4h-1",
    "M12 12v4",
    "M9 20h6",
    "M10 16h4",
  ],
  volume: ["M11 5 6 9H3v6h3l5 4V5Z", "M15.5 8.5a5 5 0 0 1 0 7", "M18.5 5.5a9 9 0 0 1 0 13"],
};

const filledPaths: Partial<Record<IconName, string[]>> = {
  spade: [
    "M12 2.8C8.2 6.35 5 9.3 5 12.4A4.15 4.15 0 0 0 9.15 16.6c.95 0 1.72-.3 2.22-.78-.24 1.72-1.14 3.1-2.74 4.18h6.74c-1.6-1.08-2.5-2.46-2.74-4.18.5.48 1.27.78 2.22.78A4.15 4.15 0 0 0 19 12.4c0-3.1-3.2-6.05-7-9.6Z",
  ],
};

export function Icon({ name, size = 20, title, className, ...props }: IconProps) {
  const filled = filledPaths[name];
  const stroked = strokePaths[name];

  return (
    <svg
      aria-hidden={title ? undefined : true}
      className={className}
      fill="none"
      height={size}
      role={title ? "img" : undefined}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      viewBox="0 0 24 24"
      width={size}
      {...props}
    >
      {title && <title>{title}</title>}
      {filled?.map((d) => (
        <path d={d} fill="currentColor" key={d} stroke="none" />
      ))}
      {stroked?.map((d) => (
        <path d={d} key={d} />
      ))}
    </svg>
  );
}

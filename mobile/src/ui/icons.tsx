import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

const P: Record<string, string> = {
  back: "m15 6-6 6 6 6",
  chevron: "m9 6 6 6-6 6",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  check: "m5 12 5 5 9-10",
  search: "m16 16 4 4",
  trash: "M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12",
  send: "M5 12h13M13 6l6 6-6 6",
  read: "M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5zM19 5h-6M19 5v12h-6",
  explore: "m15.5 8.5-2 5-5 2 2-5z",
  chat: "M5 6h14v10H9l-4 3z",
  user: "M5 19c1-3.5 4-5 7-5s6 1.5 7 5",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
  bookmark: "M7 4h10v16l-5-4-5 4z",
  reply: "M5 6h14v10H9l-4 3z",
  like: "M3 10h3v10H3zM8 10l4-7c1.5 0 2.5 1.2 2.5 2.6V9H19a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 19H8z",
  dislike: "M3 14h3V4H3zM8 14l4 7c1.5 0 2.5-1.2 2.5-2.6V15H19a2 2 0 0 0 2-2.3l-1.2-6A2 2 0 0 0 17.8 5H8z",
  cap: "M3 16a9 9 0 0 1 18 0zM21 16h2M8 8c1-2 3-3 5-3",
  photo: "M4 7h4l2-2h4l2 2h4v12H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  lock: "M8.5 11V8.2a3.5 3.5 0 0 1 7 0V11",
  more: "",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z",
  mute: "M4 10v4h4l5 4V6l-5 4zM17 9l4 6M21 9l-4 6",
  block: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM6.5 6.5l11 11",
  dice: "M5 5h14v14H5z",
  image: "m5 17 5-4 4 3 3-2 3 2",
  pencil: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  gear: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4",
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 24, color = "#000", strokeWidth = 1.8, fill }: { name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string }) {
  const common = { stroke: color, strokeWidth, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: fill ?? "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "more" ? (
        <>
          <Circle cx="5" cy="12" r="1.7" fill={color} />
          <Circle cx="12" cy="12" r="1.7" fill={color} />
          <Circle cx="19" cy="12" r="1.7" fill={color} />
        </>
      ) : name === "search" ? (
        <>
          <Circle cx="11" cy="11" r="6.5" {...common} />
          <Path d={P.search} {...common} />
        </>
      ) : name === "explore" ? (
        <>
          <Circle cx="12" cy="12" r="8" {...common} />
          <Path d={P.explore} {...common} />
        </>
      ) : name === "user" ? (
        <>
          <Circle cx="12" cy="9" r="3.5" {...common} />
          <Path d={P.user} {...common} />
        </>
      ) : name === "lock" ? (
        <>
          <Rect x="5.5" y="11" width="13" height="9" rx="2.2" {...common} />
          <Path d={P.lock} {...common} />
        </>
      ) : name === "dice" ? (
        <>
          <Rect x="4.5" y="4.5" width="15" height="15" rx="3.5" {...common} />
          <Circle cx="9" cy="9" r="1.1" fill={color} />
          <Circle cx="15" cy="15" r="1.1" fill={color} />
          <Circle cx="12" cy="12" r="1.1" fill={color} />
        </>
      ) : name === "image" ? (
        <>
          <Rect x="4" y="5" width="16" height="14" rx="2" {...common} />
          <Circle cx="9" cy="10" r="1.6" {...common} />
          <Path d={P.image} {...common} />
        </>
      ) : name === "gear" ? (
        <>
          <Circle cx="12" cy="12" r="3.2" {...common} />
          <Path d={P.gear} {...common} />
        </>
      ) : name === "eye" ? (
        <>
          <Path d={P.eye} {...common} />
          <Circle cx="12" cy="12" r="3" {...common} />
        </>
      ) : (
        <Path d={P[name]} {...common} />
      )}
    </Svg>
  );
}

/** The Echo ripple mark: three rings. */
export function Ripple({ size = 40, color = "#000", dashed = false }: { size?: number; color?: string; dashed?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Circle cx="10" cy="10" r="3" stroke={color} strokeWidth={0.9} fill="none" />
      <Circle cx="10" cy="10" r="6.2" stroke={color} strokeWidth={0.8} fill="none" strokeDasharray={dashed ? "2 1.6" : undefined} />
      <Circle cx="10" cy="10" r="9.2" stroke={color} strokeWidth={0.7} fill="none" strokeDasharray={dashed ? "1 2.6" : undefined} />
    </Svg>
  );
}

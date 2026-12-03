/** Design tokens from the approved Foundations board. */
export type Palette = {
  bg: string; raised: string; sunk: string; ink: string; ink2: string;
  line: string; lineStrong: string;
  primary: string; onPrimary: string; primaryInk: string; primarySoft: string;
  like: string; likeSoft: string; likeInk: string;
  dislike: string; dislikeSoft: string; dislikeInk: string;
  error: string; errorSoft: string; link: string;
  toast: string; toastInk: string; scrim: string;
  /** Card and raised-control shadows (boxShadow strings), sh1 to sh3 on the boards. */
  sh1: string; sh2: string; sh3: string;
};

export const light: Palette = {
  bg: "#F4F6F8", raised: "#FFFFFF", sunk: "#EAEEF2", ink: "#14181C", ink2: "#55606B",
  line: "#E1E5EA", lineStrong: "#C3CBD3",
  primary: "#0E7C7B", onPrimary: "#FFFFFF", primaryInk: "#0A5B5A", primarySoft: "#DCF0EF",
  like: "#F0A04B", likeSoft: "#FBE6CC", likeInk: "#8A4B08",
  dislike: "#6A5BA8", dislikeSoft: "#E9E4F4", dislikeInk: "#4A3D85",
  error: "#B3261E", errorSoft: "#F9DEDC", link: "#0B5FA5",
  toast: "#14181C", toastInk: "#F4F6F8", scrim: "rgba(20,24,28,0.5)",
  sh1: "0 1px 2px rgba(16,24,32,0.06), 0 1px 1px rgba(16,24,32,0.04)",
  sh2: "0 1px 2px rgba(16,24,32,0.05), 0 6px 18px rgba(16,24,32,0.07)",
  sh3: "0 2px 4px rgba(16,24,32,0.07), 0 16px 36px rgba(16,24,32,0.12)",
};

export const dark: Palette = {
  bg: "#0D1013", raised: "#161A1E", sunk: "#080A0C", ink: "#E8ECEF", ink2: "#9BA6B0",
  line: "#232A30", lineStrong: "#343E46",
  primary: "#5CC8C3", onPrimary: "#062524", primaryInk: "#8FE0DC", primarySoft: "#10302F",
  like: "#F2A859", likeSoft: "#3A2A16", likeInk: "#F6C58D",
  dislike: "#B3A5E6", dislikeSoft: "#2A2438", dislikeInk: "#D5CCF3",
  error: "#F28B82", errorSoft: "#3D1F1D", link: "#8AB4F8",
  toast: "#E8ECEF", toastInk: "#0D1013", scrim: "rgba(0,0,0,0.6)",
  sh1: "0 1px 2px rgba(0,0,0,0.4)",
  sh2: "0 1px 2px rgba(0,0,0,0.4), 0 8px 22px rgba(0,0,0,0.35)",
  sh3: "0 2px 4px rgba(0,0,0,0.5), 0 18px 40px rgba(0,0,0,0.5)",
};

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 8, md: 14, lg: 20, full: 999 } as const;

/** Serif carries people's words and titles; sans carries the interface. */
export const font = {
  serif: "Fraunces_19pt_400Regular",
  serifBold: "Fraunces_24pt_600SemiBold",
  sans: "Figtree_400Regular",
  sansMedium: "Figtree_500Medium",
  sansSemi: "Figtree_600SemiBold",
  sansBold: "Figtree_700Bold",
} as const;

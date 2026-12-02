import React from "react";
import { View } from "react-native";
import { RULES } from "../lib/rules";
import { Text } from "./text";
import { useTheme } from "./theme";

const SET: Record<string, { emoji: string; light: string; dark: string }> = {
  a01: { emoji: "🦊", light: "#FCE3CF", dark: "#4A2E1C" },
  a02: { emoji: "🦉", light: "#E7E0F4", dark: "#33294A" },
  a03: { emoji: "🐙", light: "#FBDDE6", dark: "#4A2230" },
  a04: { emoji: "🌿", light: "#DDF0D9", dark: "#223B20" },
  a05: { emoji: "🌙", light: "#DCE6F8", dark: "#202D4A" },
  a06: { emoji: "☕", light: "#EDDFCF", dark: "#3F2F20" },
  a07: { emoji: "🦋", light: "#D8EEF6", dark: "#1D3A47" },
  a08: { emoji: "🍃", light: "#E4F0D2", dark: "#2E3B1D" },
  a09: { emoji: "🐚", light: "#F7E2DA", dark: "#47291F" },
  a10: { emoji: "🌻", light: "#FBF0C6", dark: "#4A3F14" },
  a11: { emoji: "🪁", light: "#DDF0F0", dark: "#1B3F3E" },
  a12: { emoji: "🍊", light: "#FBE3C4", dark: "#4A3016" },
};

export const AVATAR_IDS = RULES.avatarIds as readonly string[];

export function Avatar({ id, size = 44 }: { id: string; size?: number }) {
  const { scheme } = useTheme();
  const a = SET[id] ?? SET.a01;
  return (
    <View
      accessibilityElementsHidden
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: scheme === "dark" ? a.dark : a.light, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}>{a.emoji}</Text>
    </View>
  );
}

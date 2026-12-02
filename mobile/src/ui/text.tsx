import React from "react";
import { Text as RNText, TextProps } from "react-native";
import { useTheme } from "./theme";
import { font } from "./tokens";

export type Variant = "display" | "title" | "voice" | "body" | "bodyStrong" | "caption" | "label" | "small" | "section";
export type Tone = "ink" | "muted" | "primary" | "error" | "onPrimary" | "link";

const base: Record<Variant, object> = {
  display: { fontFamily: font.serifBold, fontSize: 32, lineHeight: 36, letterSpacing: -0.3 },
  title: { fontFamily: font.serifBold, fontSize: 22, lineHeight: 27 },
  voice: { fontFamily: font.serif, fontSize: 19, lineHeight: 29 },
  body: { fontFamily: font.sans, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: font.sansSemi, fontSize: 16, lineHeight: 23 },
  caption: { fontFamily: font.sans, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: font.sansSemi, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: font.sans, fontSize: 12, lineHeight: 16 },
  section: { fontFamily: font.sansBold, fontSize: 12, lineHeight: 16, letterSpacing: 0.9, textTransform: "uppercase" },
};

export function Text({ variant = "body", tone, style, ...rest }: TextProps & { variant?: Variant; tone?: Tone }) {
  const { colors } = useTheme();
  const defaultTone: Tone = variant === "caption" || variant === "section" ? "muted" : "ink";
  const color = {
    ink: colors.ink, muted: colors.ink2, primary: colors.primaryInk,
    error: colors.error, onPrimary: colors.onPrimary, link: colors.link,
  }[tone ?? defaultTone];
  return <RNText {...rest} style={[base[variant], { color }, style]} />;
}

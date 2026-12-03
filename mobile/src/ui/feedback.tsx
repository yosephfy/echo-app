import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "./button";
import { Ripple } from "./icons";
import { Text } from "./text";
import { useTheme } from "./theme";
import { font, radius } from "./tokens";

export function Banner({ text, tone = "info", style }: { text: string; tone?: "info" | "error"; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole={tone === "error" ? "alert" : undefined}
      style={[{ backgroundColor: tone === "error" ? colors.errorSoft : colors.sunk, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 14 }, style]}>
      <Text variant="body" tone={tone === "error" ? "error" : "ink"} style={{ fontSize: 14, lineHeight: 19, fontFamily: font.sansMedium }}>{text}</Text>
    </View>
  );
}

export function Skeleton({ width, height = 14, style, round }: { width?: number | `${number}%`; height?: number; style?: ViewStyle; round?: boolean }) {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.5, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[{ width: width ?? "100%", height, backgroundColor: colors.sunk, borderRadius: round ? height / 2 : 6, opacity: v }, style]} />;
}

export function EmptyState({ title, body, action, onAction, error, plain, dashed }: { title: string; body?: string; action?: string; onAction?: () => void; error?: boolean; plain?: boolean; dashed?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      {plain ? null : <Ripple size={64} color={error ? colors.error : colors.primary} dashed={error || dashed} />}
      <Text variant="title" style={{ textAlign: "center" }}>{title}</Text>
      {body ? <Text tone="muted" style={{ textAlign: "center" }}>{body}</Text> : null}
      {action ? <Button label={action} onPress={onAction} variant={error ? "primary" : "secondary"} /> : null}
    </View>
  );
}

type ToastCtx = { show: (message: string) => void };
const ToastContext = createContext<ToastCtx>({ show: () => undefined });
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((m: string) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 2600);
  }, []);
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {message ? (
        <SafeAreaView pointerEvents="none" edges={["top"]} style={styles.toastWrap}>
          <View style={[styles.toast, { backgroundColor: colors.toast }]} accessibilityLiveRegion="polite">
            <Text variant="label" style={{ color: colors.toastInk }}>{message}</Text>
          </View>
        </SafeAreaView>
      ) : null}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
  toastWrap: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 8 },
  toast: { borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12 },
});

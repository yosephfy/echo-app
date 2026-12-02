import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { useCooldown } from "../api/queries";
import { formatWait } from "../lib/time";
import { Icon, IconName } from "../ui/icons";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { radius } from "../ui/tokens";

const DAY = 24 * 3600;
const C = 2 * Math.PI * 29;

const TABS: Record<string, { label: string; icon: IconName }> = {
  Read: { label: "Read", icon: "read" },
  Explore: { label: "Explore", icon: "explore" },
  Messages: { label: "Messages", icon: "chat" },
  You: { label: "You", icon: "user" },
};

/** The raised Write button: a plain plus when you can post, a lock inside a filling ring while you wait. */
function WriteButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const cooldown = useCooldown();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);

  const data = cooldown.data;
  const opensAt = data?.nextPostAt ? new Date(data.nextPostAt).getTime() : null;
  const remaining = opensAt ? Math.max(0, Math.ceil((opensAt - now) / 1000)) : 0;
  const state: "open" | "locked" | "unknown" = !data ? "unknown" : remaining > 0 ? "locked" : "open";
  const pct = state === "locked" ? Math.min(1, Math.max(0, 1 - remaining / DAY)) : 0;
  useEffect(() => { if (opensAt && remaining === 0) void cooldown.refetch(); }, [remaining]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = state === "open" ? "Write" : state === "locked" ? `Write, locked. Opens in ${formatWait(remaining)}` : "Write, checking when you can post";
  return (
    <View style={{ alignItems: "center" }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
        style={[styles.write, { backgroundColor: state === "open" ? colors.primary : colors.raised, shadowColor: "#000" }]}>
        {state === "open" ? (
          <Text style={{ color: colors.onPrimary, fontSize: 30, lineHeight: 34, fontWeight: "300" }}>+</Text>
        ) : (
          <>
            <Svg width={64} height={64} viewBox="0 0 64 64" style={{ position: "absolute", left: -4, top: -4, transform: [{ rotate: "-90deg" }] }}>
              {state === "unknown" ? (
                <Circle cx="32" cy="32" r="29" stroke={colors.lineStrong} strokeWidth={3} strokeLinecap="round" strokeDasharray="3 6" fill="none" />
              ) : (
                <>
                  <Circle cx="32" cy="32" r="29" stroke={colors.lineStrong} strokeWidth={3} fill="none" />
                  <Circle cx="32" cy="32" r="29" stroke={colors.primary} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${C * pct} ${C}`} />
                </>
              )}
            </Svg>
            <Icon name="lock" size={22} color={colors.ink2} strokeWidth={1.9} />
          </>
        )}
      </Pressable>
    </View>
  );
}

export function WriteNote() {
  const cooldown = useCooldown();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const data = cooldown.data;
  if (!data) return <Text variant="small" tone="muted" style={styles.note}>Checking when you can post…</Text>;
  const remaining = data.nextPostAt ? Math.max(0, Math.ceil((new Date(data.nextPostAt).getTime() - now) / 1000)) : 0;
  return remaining > 0 ? <Text variant="small" tone="muted" style={styles.note}>Opens in {formatWait(remaining)}</Text> : null;
}

export default function TabBar({ state, navigation }: BottomTabBarProps & { navigation: any }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const routes = state.routes;
  const render = (r: (typeof routes)[number], index: number) => {
    const t = TABS[r.name];
    const focused = state.index === index;
    const color = focused ? colors.primaryInk : colors.ink2;
    return (
      <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{ selected: focused }}
        onPress={() => { const e = navigation.emit({ type: "tabPress", target: r.key, canPreventDefault: true }); if (!focused && !e.defaultPrevented) navigation.navigate(r.name); }}
        style={styles.tab}>
        <Icon name={t.icon} size={24} color={color} />
        <Text variant="small" style={{ color, fontWeight: "600", fontSize: 11 }}>{t.label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 10), backgroundColor: colors.bg }}>
      <View style={[styles.bar, { backgroundColor: colors.raised, borderColor: colors.line }]}>
        {render(routes[0], 0)}
        {render(routes[1], 1)}
        <WriteButton onPress={() => navigation.getParent()?.navigate("Composer")} />
        {render(routes[2], 2)}
        {render(routes[3], 3)}
      </View>
      <WriteNote />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 14, paddingTop: 8, paddingBottom: 10, borderWidth: 1, borderRadius: 26,
    shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  tab: { minWidth: 60, minHeight: 44, alignItems: "center", justifyContent: "center", gap: 3 },
  write: { width: 56, height: 56, borderRadius: radius.full, alignItems: "center", justifyContent: "center", marginTop: -22, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  note: { textAlign: "center", paddingTop: 6 },
});

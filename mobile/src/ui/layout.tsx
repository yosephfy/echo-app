import React from "react";
import { Pressable, ScrollView, ScrollViewProps, StyleSheet, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { IconButton } from "./button";
import { Icon } from "./icons";
import { Text } from "./text";
import { useTheme } from "./theme";
import { space } from "./tokens";

export function Screen({ children, edges = ["top", "bottom"], style }: { children: React.ReactNode; edges?: ("top" | "bottom" | "left" | "right")[]; style?: ViewStyle }) {
  const { colors } = useTheme();
  return <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>{children}</SafeAreaView>;
}

export function TopBar({ title, onBack, right, left, center }: { title?: string; onBack?: () => void; right?: React.ReactNode; left?: React.ReactNode; center?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.top}>
      <View style={styles.side}>
        {left ?? (onBack ? (
          <IconButton label="Back" onPress={onBack}><Icon name="back" color={colors.ink} /></IconButton>
        ) : null)}
      </View>
      {center ?? <Text variant="title" numberOfLines={1} style={{ fontSize: 18, flexShrink: 1 }}>{title}</Text>}
      <View style={[styles.side, { alignItems: "flex-end" }]}>{right}</View>
    </View>
  );
}

/** A top-level screen title on the left, with an optional action on the right (the board's e-topbar). */
export function TitleBar({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 8, minHeight: 56 }}>
      <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Text>
      {right}
    </View>
  );
}

export function ScrollBody(props: ScrollViewProps & { gap?: number }) {
  const { gap = 16, contentContainerStyle, ...rest } = props;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" {...rest}
      contentContainerStyle={[{ padding: space.md, gap, flexGrow: 1 }, contentContainerStyle]} />
  );
}

export function Section({ title }: { title: string }) {
  return <Text variant="section" style={{ paddingTop: 8 }}>{title}</Text>;
}

export function Row({ label, value, onPress, danger, end }: { label: string; value?: string; onPress?: () => void; danger?: boolean; end?: React.ReactNode }) {
  const { colors } = useTheme();
  const inner = (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      <Text variant="bodyStrong" tone={danger ? "error" : "ink"} style={{ flex: 1 }}>{label}</Text>
      {value ? <Text tone="muted">{value}</Text> : null}
      {end}
      {onPress && !end ? <Icon name="chevron" size={18} color={colors.ink2} /> : null}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress}>{inner}</Pressable> : inner;
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />;
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, minHeight: 52 },
  side: { width: 76, flexDirection: "row", alignItems: "center" },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
});

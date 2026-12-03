import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, ViewStyle } from "react-native";
import { Icon, IconName } from "./icons";
import { Text } from "./text";
import { useTheme } from "./theme";
import { font, radius } from "./tokens";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "sm";
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
  style?: ViewStyle;
  testID?: string;
  icon?: IconName;
};

export function Button({ label, onPress, variant = "secondary", size = "md", disabled, loading, block, style, testID, icon }: Props) {
  const { colors } = useTheme();
  const off = disabled || loading;
  const bg =
    variant === "primary" ? colors.primary
    : variant === "danger" ? colors.errorSoft
    : variant === "secondary" ? colors.raised : "transparent";
  const fg =
    variant === "primary" ? colors.onPrimary
    : variant === "danger" ? colors.error
    : variant === "ghost" ? colors.primaryInk : colors.ink;
  const border = variant === "secondary" ? colors.lineStrong : "transparent";
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === "sm" && styles.small,
        block && styles.block,
        { backgroundColor: off ? colors.sunk : bg, borderColor: off ? "transparent" : border, opacity: pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.ink2} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Icon name={icon} size={20} color={off ? colors.ink2 : fg} /> : null}
          <Text style={{ fontFamily: font.sansSemi, fontSize: size === "sm" ? 14 : 16, color: off ? colors.ink2 : fg }}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ children, onPress, label, size = 44, disabled }: { children: React.ReactNode; onPress?: () => void; label: string; size?: number; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} hitSlop={4}
      style={({ pressed }) => ({ width: size, height: size, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.4 : pressed ? 0.6 : 1 })}>
      <View>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, paddingHorizontal: 22, borderRadius: radius.full, borderWidth: 1, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  small: { minHeight: 40, paddingHorizontal: 14 },
  block: { alignSelf: "stretch" },
});

import React, { useRef, useState } from "react";
import { Pressable, StyleSheet, Switch as RNSwitch, TextInput, TextInputProps, View } from "react-native";
import { RULES } from "../lib/rules";
import { Icon } from "./icons";
import { Text } from "./text";
import { useTheme } from "./theme";
import { font, radius } from "./tokens";

type FieldProps = Omit<TextInputProps, "style"> & {
  label?: string;
  error?: string | null;
  hint?: string;
  valid?: boolean;
  rightText?: string;
  onRightPress?: () => void;
  counter?: string;
  disabled?: boolean;
};

export function Field({ label, error, hint, valid, rightText, onRightPress, counter, disabled, multiline, ...rest }: FieldProps) {
  const { colors } = useTheme();
  const [focus, setFocus] = useState(false);
  const border = error ? colors.error : focus ? colors.primary : colors.lineStrong;
  return (
    <View style={{ gap: 6, opacity: disabled ? 0.6 : 1 }}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View style={[styles.box, multiline && { alignItems: "flex-start", minHeight: 120 }, { backgroundColor: colors.raised, borderColor: border }]}>
        <TextInput
          {...rest}
          multiline={multiline}
          editable={!disabled}
          placeholderTextColor={colors.ink2}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          accessibilityLabel={label}
          style={[styles.input, { color: colors.ink }, multiline && { paddingTop: 12, textAlignVertical: "top" }]}
        />
        {rightText ? (
          <Pressable accessibilityRole="button" onPress={onRightPress} hitSlop={8}>
            <Text variant="label" tone="primary">{rightText}</Text>
          </Pressable>
        ) : valid ? <Icon name="check" size={18} color={colors.primary} /> : null}
      </View>
      {error || hint || counter ? (
        <View style={styles.hintRow}>
          <Text variant="small" tone={error ? "error" : "muted"} style={{ flexShrink: 1 }}>{error ?? hint ?? ""}</Text>
          {counter ? <Text variant="small" tone="muted">{counter}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

/** A password field with a Show button and a bar that fills to the minimum length. */
export function PasswordField({ label, value, onChangeText, error, placeholder, showBar, hint, autoComplete }: {
  label: string; value: string; onChangeText: (t: string) => void; error?: string | null; placeholder?: string; showBar?: boolean; hint?: string;
  autoComplete?: "password" | "new-password" | "current-password";
}) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(false);
  const len = [...value].length;
  const pct = Math.min(1, len / RULES.password.min);
  return (
    <View>
      <Field label={label} value={value} onChangeText={onChangeText} placeholder={placeholder} secureTextEntry={!shown}
        autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete} error={error}
        rightText={shown ? "Hide" : "Show"} onRightPress={() => setShown((s) => !s)} />
      {showBar ? (
        <>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.sunk, marginTop: 10, overflow: "hidden" }}>
            <View style={{ width: `${pct * 100}%`, height: 4, backgroundColor: error ? colors.error : colors.primary }} />
          </View>
          <View style={[styles.hintRow, { marginTop: 6 }]}>
            <Text variant="small" tone="muted">{hint ?? `At least ${RULES.password.min} characters. Spaces and symbols are fine.`}</Text>
            <Text variant="small" tone="muted">{len >= RULES.password.min ? `${len} characters` : `${RULES.password.min - len} needed`}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Six boxes over one hidden input. Calls onComplete when the last digit is typed. */
export function CodeInput({ value, onChange, onComplete, state = "idle", autoFocus }: {
  value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; state?: "idle" | "error" | "ok"; autoFocus?: boolean;
}) {
  const { colors } = useTheme();
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const n = RULES.code.length;
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel={`${n}-digit code`} style={{ alignItems: "center" }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {Array.from({ length: n }).map((_, i) => {
          const active = i === Math.min(value.length, n - 1) && state === "idle";
          const border = state === "error" ? colors.error : state === "ok" ? colors.primary : active ? colors.primary : colors.lineStrong;
          return (
            <View key={i} style={[styles.codeBox, { borderColor: border, backgroundColor: state === "ok" ? colors.primarySoft : colors.raised }]}>
              <Text variant="title" style={{ fontSize: 26 }}>{value[i] ?? ""}</Text>
            </View>
          );
        })}
      </View>
      <TextInput ref={ref} value={value} autoFocus={autoFocus} keyboardType="number-pad" maxLength={n}
        textContentType="oneTimeCode" autoComplete="sms-otp"
        onChangeText={(t) => {
          const digits = t.replace(/\D/g, "").slice(0, n);
          onChange(digits);
          if (digits.length === n) onComplete?.(digits);
        }}
        style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} />
    </Pressable>
  );
}

export function SearchField({ value, onChangeText, placeholder, autoFocus }: { value: string; onChangeText: (t: string) => void; placeholder: string; autoFocus?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: colors.raised, borderColor: colors.line, borderRadius: radius.full }]}>
      <Icon name="search" size={20} color={colors.ink2} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.ink2}
        autoCapitalize="none" autoCorrect={false} autoFocus={autoFocus} returnKeyType="search" accessibilityLabel={placeholder}
        style={[styles.input, { color: colors.ink, paddingLeft: 8 }]} />
      {value ? (
        <Pressable accessibilityLabel="Clear" onPress={() => onChangeText("")} hitSlop={8}><Icon name="close" size={18} color={colors.ink2} /></Pressable>
      ) : null}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: colors.sunk, borderRadius: radius.full, padding: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={{ paddingHorizontal: 14, minHeight: 36, justifyContent: "center", borderRadius: radius.full, backgroundColor: on ? colors.raised : "transparent" }}>
            <Text variant="label" tone={on ? "ink" : "muted"}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onValueChange, disabled, label }: { value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  const { colors } = useTheme();
  return (
    <RNSwitch accessibilityLabel={label} value={value} disabled={disabled} onValueChange={onValueChange}
      trackColor={{ true: colors.primary, false: colors.lineStrong }} thumbColor="#FFFFFF" />
  );
}

/** One option in a row of choices, such as the intent picker. */
export function Choice({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, justifyContent: "center",
        borderColor: on ? colors.primary : colors.lineStrong, backgroundColor: on ? colors.primarySoft : "transparent" }}>
      <Text variant="label" tone={on ? "primary" : "ink"}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  input: { flex: 1, fontFamily: font.sans, fontSize: 16, minHeight: 50 },
  hintRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  codeBox: { width: 46, height: 56, borderRadius: radius.md, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});

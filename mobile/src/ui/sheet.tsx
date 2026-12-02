import React from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Banner } from "./feedback";
import { Button } from "./button";
import { Text } from "./text";
import { useTheme } from "./theme";

export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.scrim, { backgroundColor: colors.scrim }]} onPress={onClose} accessibilityLabel="Close" />
      <View pointerEvents="box-none" style={styles.anchor}>
        <SafeAreaView edges={["bottom"]} style={[styles.sheet, { backgroundColor: colors.raised }]}>
          <View style={[styles.grab, { backgroundColor: colors.lineStrong }]} />
          <View style={{ padding: 20, paddingTop: 12, gap: 14 }}>{children}</View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function MenuSheet({ visible, onClose, items }: {
  visible: boolean; onClose: () => void;
  items: { label: string; onPress: () => void; danger?: boolean }[];
}) {
  const { colors } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose}>
      {items.map((it) => (
        <Pressable key={it.label} accessibilityRole="button" onPress={() => { onClose(); it.onPress(); }}
          style={{ minHeight: 48, justifyContent: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line }}>
          <Text variant="bodyStrong" tone={it.danger ? "error" : "ink"}>{it.label}</Text>
        </Pressable>
      ))}
      <Button label="Cancel" variant="ghost" block onPress={onClose} />
    </Sheet>
  );
}

export function ConfirmSheet({ visible, title, message, confirmLabel, cancelLabel = "Cancel", danger, loading, error, offline, onConfirm, onCancel, children }: {
  children?: React.ReactNode;
  visible: boolean; title: string; message?: string; confirmLabel: string; cancelLabel?: string;
  danger?: boolean; loading?: boolean; error?: string | null; offline?: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Sheet visible={visible} onClose={loading ? () => undefined : onCancel}>
      <Text variant="title">{title}</Text>
      {children}
      {message ? <Text variant="caption">{message}</Text> : null}
      {offline ? <Banner text="You're offline. Connect to the internet and try again." /> : null}
      {error ? <Banner tone="error" text={error} /> : null}
      <Button label={confirmLabel} variant={danger ? "danger" : "primary"} block loading={loading} disabled={offline} onPress={onConfirm} />
      <Button label={cancelLabel} variant="ghost" block disabled={loading} onPress={onCancel} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFillObject },
  anchor: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  grab: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, marginTop: 8 },
});

import React from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Screen } from "./layout";
import { useTheme } from "./theme";

/** A screen with a fixed bottom bar (the main action), as the form boards draw it. */
export function FormScreen({ top, children, bottom }: { top: React.ReactNode; children: React.ReactNode; bottom?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {top}
        <View style={{ flex: 1 }}>{children}</View>
        {bottom ? (
          <View style={{ padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg }}>{bottom}</View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

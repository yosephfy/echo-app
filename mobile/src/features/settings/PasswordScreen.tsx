import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { View } from "react-native";
import { api, ApiError } from "../../api/client";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { RULES } from "../../lib/rules";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { PasswordField } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function PasswordScreen({ navigation }: NativeStackScreenProps<RootParams, "Password">) {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user)!;
  const signIn = useAuth((s) => s.signIn);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState(false);
  const ready = current.length > 0 && [...next].length >= RULES.password.min;

  async function save() {
    setBusy(true); setError(null);
    try {
      const r = await api.patch<{ access_token: string }>("/users/me/credentials", { currentPassword: current, password: next });
      await signIn(r.access_token, user);
      setDone(true);
    } catch (e) { setError(e instanceof ApiError ? e : new ApiError(0, "We couldn't change your password right now. Please try again.")); }
    finally { setBusy(false); }
  }

  if (done) {
    return (
      <FormScreen top={<TopBar title="Password" onBack={() => navigation.goBack()} />} bottom={<Button label="Done" variant="primary" block onPress={() => navigation.goBack()} />}>
        <ScrollBody contentContainerStyle={{ alignItems: "center", gap: 12, paddingTop: 56, paddingHorizontal: 32 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={30} color={colors.primaryInk} /></View>
          <Text variant="title">Password changed</Text>
          <Text tone="muted" style={{ textAlign: "center" }}>Use your new password the next time you sign in.</Text>
        </ScrollBody>
      </FormScreen>
    );
  }
  const fieldError = error && ["TOO_SHORT", "TOO_COMMON", "SAME_AS_EMAIL"].includes(error.code ?? "") ? error.message : null;
  return (
    <FormScreen top={<TopBar title="Password" onBack={() => navigation.goBack()} />}
      bottom={<Button label={busy ? "Saving…" : "Change password"} variant="primary" block disabled={!ready} loading={busy} onPress={save} />}>
      <ScrollBody>
        {error?.offline ? <Banner text="You're offline. Connect to the internet to change your password." /> : null}
        {error?.code === "WRONG_PASSWORD" ? <Banner tone="error" text="That password isn't right. Check it and try again." /> : null}
        {error && !error.offline && !error.code ? <Banner tone="error" text="We couldn't change your password right now. Please try again." /> : null}
        <PasswordField label="Current password" value={current} onChangeText={setCurrent} placeholder="Your current password" autoComplete="current-password"
          error={!current && next ? "Enter your current password." : null} />
        <PasswordField label="New password" value={next} onChangeText={setNext} showBar placeholder={`At least ${RULES.password.min} characters`} autoComplete="new-password"
          error={fieldError ?? (next && [...next].length < RULES.password.min ? `Use at least ${RULES.password.min} characters.` : null)} />
      </ScrollBody>
    </FormScreen>
  );
}

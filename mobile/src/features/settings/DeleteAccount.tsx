import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { View } from "react-native";
import { api, ApiError } from "../../api/client";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { PasswordField } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { ConfirmSheet } from "../../ui/sheet";
import { Text } from "../../ui/text";

export default function DeleteAccount({ navigation }: NativeStackScreenProps<RootParams, "DeleteAccount">) {
  const signOut = useAuth((s) => s.signOut);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function remove() {
    setBusy(true); setError(null);
    try {
      await api.del("/users/me", { password });
      await signOut("ACCOUNT_DELETED");
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "We couldn't delete your account. Nothing was removed."));
      if (e instanceof ApiError && e.code === "WRONG_PASSWORD") setConfirm(false);
    } finally { setBusy(false); }
  }

  const wrong = error?.code === "WRONG_PASSWORD";
  return (
    <FormScreen top={<TopBar title="Delete account" onBack={() => navigation.goBack()} />}
      bottom={<Button label="Delete my account" variant="danger" block disabled={!password} onPress={() => { setError(null); setConfirm(true); }} />}>
      <ScrollBody gap={12}>
        {wrong ? <Banner tone="error" text="That password isn't right. Your account was not deleted." /> : null}
        <Text variant="display">Delete your account</Text>
        <Text tone="muted">This removes, for good:</Text>
        <View style={{ gap: 4, paddingLeft: 4 }}>
          {["your posts and their photos", "your replies, reactions and saved posts", "your messages", "your handle, avatar and bio"].map((t) => (
            <Text key={t} tone="muted">•  {t}</Text>
          ))}
        </View>
        <Text tone="muted">You can't get any of it back, and there is no way to recover the account.</Text>
        <PasswordField label="Your password" value={password} onChangeText={(t) => { setPassword(t); if (wrong) setError(null); }} placeholder="Enter your password to continue"
          autoComplete="current-password" invalid={wrong} />
      </ScrollBody>
      <ConfirmSheet visible={confirm} danger title="Delete your account for good?" message="Everything listed on the screen will be removed now."
        confirmLabel={busy ? "Deleting…" : "Delete account"} cancelLabel="Keep my account" loading={busy} offline={!!error?.offline}
        error={error && !error.offline && !wrong ? "We couldn't delete your account. Nothing was removed. Please try again." : null}
        onConfirm={remove} onCancel={() => setConfirm(false)} />
    </FormScreen>
  );
}

import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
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
  const [step, setStep] = useState<1 | 2>(1);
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

  return (
    <FormScreen top={<TopBar title="Delete account" onBack={() => (step === 2 ? setStep(1) : navigation.goBack())} />}
      bottom={step === 1
        ? <Button label="Continue" variant="danger" block onPress={() => setStep(2)} />
        : <Button label="Delete my account" variant="danger" block disabled={!password} onPress={() => setConfirm(true)} />}>
      <ScrollBody>
        {step === 1 ? (
          <>
            <Text variant="display">Delete your account</Text>
            <Text tone="muted">This removes, for good:</Text>
            <Text tone="muted">•  Your posts and their photos{"\n"}•  Your replies, reactions and saved posts{"\n"}•  Your messages{"\n"}•  Your handle, avatar and bio</Text>
            <Text variant="bodyStrong">You can't get any of it back.</Text>
          </>
        ) : (
          <>
            <Text variant="display">Enter your password</Text>
            <Text tone="muted">We ask for your password to be sure this is you.</Text>
            {error?.code === "WRONG_PASSWORD" ? <Banner tone="error" text="That password isn't right. Check it and try again." /> : null}
            <PasswordField label="Password" value={password} onChangeText={setPassword} autoComplete="current-password" />
          </>
        )}
      </ScrollBody>
      <ConfirmSheet visible={confirm} danger title="Delete your account?" message="Everything is removed right away and can't be restored."
        confirmLabel={busy ? "Deleting…" : "Delete account"} loading={busy} offline={!!error?.offline}
        error={error && !error.offline && error.code !== "WRONG_PASSWORD" ? "We couldn't delete your account. Nothing was removed. Please try again." : null}
        onConfirm={remove} onCancel={() => setConfirm(false)} />
    </FormScreen>
  );
}

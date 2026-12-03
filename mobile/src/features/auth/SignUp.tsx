import React, { useState } from "react";
import { Linking, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api, ApiError, BASE_URL } from "../../api/client";
import type { RootParams } from "../../app/types";
import { RULES } from "../../lib/rules";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Field, PasswordField } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { font } from "../../ui/tokens";
import { EMAIL_RE } from "./SignIn";

export default function SignUp({ navigation }: NativeStackScreenProps<RootParams, "SignUp">) {
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const emailOk = EMAIL_RE.test(email.trim());
  const long = [...password].length >= RULES.password.min;
  const passwordError = error && ["TOO_SHORT", "TOO_COMMON", "SAME_AS_EMAIL"].includes(error.code ?? "") ? error.message : null;
  const ready = emailOk && long;

  async function submit() {
    setBusy(true); setError(null);
    try {
      await api.post("/auth/register/start", { email: email.trim(), password });
      navigation.navigate("VerifyEmail", { email: email.trim().toLowerCase() });
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(-1, "Something went wrong. Try again."));
    } finally { setBusy(false); }
  }

  return (
    <FormScreen top={<TopBar title="Create account" onBack={() => navigation.goBack()} />}
      bottom={(
        <>
          <Text variant="caption" style={{ textAlign: "center" }}>
            By continuing you agree to the{" "}
            <Text variant="caption" tone="primary" style={{ fontWeight: "700" }} onPress={() => Linking.openURL(`${BASE_URL}/legal/terms`)}>Terms</Text>
            {" "}and the{" "}
            <Text variant="caption" tone="primary" style={{ fontWeight: "700" }} onPress={() => Linking.openURL(`${BASE_URL}/legal/privacy`)}>Privacy Policy</Text>.
          </Text>
          <Button label={busy ? "Sending your code…" : "Continue"} variant="primary" block disabled={!ready} loading={busy} onPress={submit} />
        </>
      )}>
      <ScrollBody>
        <Text variant="display">Join Echo</Text>
        <Text tone="muted">Your email stays private. We'll send a code to confirm it's yours.</Text>
        {error?.offline ? <Banner text="You're offline. Connect to the internet to continue." /> : null}
        {error?.code === "EMAIL_TAKEN" ? (
          <Banner tone="error" text="That email already has an account. Sign in instead." />
        ) : error && !error.offline && !passwordError ? <Banner tone="error" text={error.message} /> : null}
        <Field label="Email" value={email} onChangeText={setEmail} onBlur={() => setTouched(true)} placeholder="you@example.com"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
          error={touched && email.length > 0 && !emailOk ? "Enter an email like name@example.com." : null} valid={emailOk} />
        <PasswordField label="Password" value={password} onChangeText={setPassword} placeholder={`At least ${RULES.password.min} characters`}
          showBar error={passwordError ?? (touched && password.length > 0 && !long ? `Use at least ${RULES.password.min} characters.` : null)} autoComplete="new-password" />
        <View style={{ flex: 1 }} />
        <Text variant="caption" style={{ textAlign: "center" }}>
          Already have an account? <Text variant="caption" accessibilityRole="link" onPress={() => navigation.navigate("SignIn")} style={{ fontFamily: font.sansBold, color: colors.primaryInk }}>Sign in</Text>
        </Text>
      </ScrollBody>
    </FormScreen>
  );
}

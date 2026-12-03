import React, { useState } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api, ApiError } from "../../api/client";
import type { Session } from "../../api/types";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Field, PasswordField } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { font } from "../../ui/tokens";
import { NoticeBanner } from "./Welcome";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignIn({ navigation }: NativeStackScreenProps<RootParams, "SignIn">) {
  const { colors } = useTheme();
  const signIn = useAuth((s) => s.signIn);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const emailBad = touched && email.length > 0 && !EMAIL_RE.test(email.trim());
  const ready = EMAIL_RE.test(email.trim()) && password.length > 0;

  async function submit() {
    setBusy(true); setError(null);
    try {
      const s = await api.post<Session>("/auth/login", { email: email.trim(), password });
      await signIn(s.access_token, s.user);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(-1, "Something went wrong. Try again."));
    } finally { setBusy(false); }
  }

  return (
    <FormScreen top={<TopBar title="Sign in" onBack={() => navigation.goBack()} />}
      bottom={<Button testID="sign-in-submit" label={busy ? "Signing in…" : "Sign in"} variant="primary" block disabled={!ready} loading={busy} onPress={submit} />}>
      <ScrollBody>
        <Text variant="display">Welcome back</Text>
        <NoticeBanner />
        {error?.offline ? <Banner text="You're offline. Connect to the internet to sign in." /> : null}
        {error && !error.offline ? <Banner tone="error" text={error.message} /> : null}
        <Field label="Email" value={email} onChangeText={setEmail} onBlur={() => setTouched(true)} placeholder="you@example.com"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
          error={emailBad ? "Enter an email like name@example.com." : null} valid={EMAIL_RE.test(email.trim())} />
        <PasswordField label="Password" value={password} onChangeText={setPassword} placeholder="Your password" autoComplete="current-password" />
        <Button label="Forgot password?" variant="ghost" onPress={() => navigation.navigate("ForgotPassword")} style={{ alignSelf: "center" }} />
        <View style={{ flex: 1 }} />
        <Text variant="caption" style={{ textAlign: "center" }}>
          New to Echo? <Text variant="caption" accessibilityRole="link" onPress={() => navigation.navigate("SignUp")} style={{ fontFamily: font.sansBold, color: colors.primaryInk }}>Create an account</Text>
        </Text>
      </ScrollBody>
    </FormScreen>
  );
}

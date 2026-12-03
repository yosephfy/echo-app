import { View } from "react-native";
import React, { useEffect, useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api, ApiError } from "../../api/client";
import type { RootParams } from "../../app/types";
import { RULES } from "../../lib/rules";
import { Button } from "../../ui/button";
import { Banner, useToast } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { CodeInput, Field, PasswordField } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { EMAIL_RE } from "./SignIn";

type Step = "email" | "code" | "password" | "done";

export default function ForgotPassword({ navigation }: NativeStackScreenProps<RootParams, "ForgotPassword">) {
  const { colors } = useTheme();
  const toast = useToast();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const fail = (e: unknown) => setError(e instanceof ApiError ? e : new ApiError(-1, "Something went wrong. Try again."));

  async function sendCode(resend = false) {
    setBusy(true); setError(null);
    try {
      const r = await api.post<{ resendAfterSeconds: number }>("/auth/password/forgot", { email: email.trim() });
      setWait(r.resendAfterSeconds); setCode("");
      if (resend) toast.show(`New code sent to ${email.trim()}`); else setStep("code");
    } catch (e) { fail(e); } finally { setBusy(false); }
  }

  async function verify(value: string) {
    setBusy(true); setError(null);
    try {
      const r = await api.post<{ resetToken: string }>("/auth/password/verify", { email: email.trim(), code: value });
      setResetToken(r.resetToken); setStep("password");
    } catch (e) { fail(e); } finally { setBusy(false); }
  }

  async function save() {
    setBusy(true); setError(null);
    try {
      await api.post("/auth/password/reset", { resetToken, password });
      setStep("done");
    } catch (e) { fail(e); } finally { setBusy(false); }
  }

  const back = () => (step === "email" || step === "done" ? navigation.goBack() : setStep(step === "password" ? "code" : "email"));
  const offline = error?.offline ? <Banner text="You're offline. Connect to the internet to reset your password." /> : null;
  const generic = error && !error.offline && !["CODE_WRONG", "CODE_EXPIRED", "TOO_SHORT", "TOO_COMMON", "SAME_AS_EMAIL"].includes(error.code ?? "")
    ? <Banner tone="error" text={error.code === undefined ? "We couldn't send the code. Check your connection and try again." : error.message} /> : null;
  const mm = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`;

  if (step === "done") {
    return (
      <FormScreen top={<TopBar title="Reset password" />} bottom={<Button label="Sign in" variant="primary" block onPress={() => navigation.navigate("SignIn")} />}>
        <ScrollBody contentContainerStyle={{ alignItems: "center", gap: 12, paddingTop: 56, paddingHorizontal: 32 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={30} color={colors.primaryInk} /></View>
          <Text variant="title">Password updated</Text>
          <Text tone="muted" style={{ textAlign: "center" }}>Sign in with your new password. Anywhere you were signed in has been signed out.</Text>
        </ScrollBody>
      </FormScreen>
    );
  }

  return (
    <FormScreen top={<TopBar title="Reset password" onBack={back} />}
      bottom={step === "email" ? (
        <Button label={busy ? "Sending…" : "Send code"} variant="primary" block disabled={!EMAIL_RE.test(email.trim())} loading={busy} onPress={() => sendCode()} />
      ) : step === "code" ? (
        <Button label="Verify" variant="primary" block disabled={code.length !== RULES.code.length} loading={busy} onPress={() => verify(code)} />
      ) : (
        <Button label={busy ? "Saving…" : "Save password"} variant="primary" block disabled={[...password].length < RULES.password.min} loading={busy} onPress={save} />
      )}>
      <ScrollBody gap={20}>
        {offline}{generic}
        {step === "email" ? (
          <>
            <Text variant="display">Forgot your password?</Text>
            <Text tone="muted">Enter the email you signed up with and we will send a 6-digit code.</Text>
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} valid={EMAIL_RE.test(email.trim())} />
          </>
        ) : step === "code" ? (
          <>
            <Text variant="display">Check your email</Text>
            <Text tone="muted">If there is an account for <Text variant="bodyStrong">{email.trim()}</Text>, we sent a 6-digit code. It can take a minute, so check your spam folder too.</Text>
            <CodeInput value={code} onChange={(v) => { setCode(v); setError(null); }} onComplete={verify} state={error?.code === "CODE_WRONG" || error?.code === "CODE_EXPIRED" ? "error" : "idle"} autoFocus />
            {error?.code === "CODE_WRONG" || error?.code === "CODE_EXPIRED" ? <Text variant="caption" tone="error" style={{ textAlign: "center" }}>{error.message}</Text> : null}
            {wait > 0 && error?.code !== "CODE_EXPIRED" ? (
              <Text variant="caption" style={{ textAlign: "center" }}>Didn't get it? You can ask for a new code in {mm}.</Text>
            ) : <Button label="Send a new code" onPress={() => sendCode(true)} style={{ alignSelf: "center" }} />}
            <Button label="Wrong email? Go back" variant="ghost" onPress={() => setStep("email")} style={{ alignSelf: "center" }} />
          </>
        ) : (
          <>
            <Text variant="display">Choose a new password</Text>
            <Text tone="muted">At least {RULES.password.min} characters. Anything goes.</Text>
            <PasswordField label="New password" value={password} onChangeText={setPassword} showBar autoComplete="new-password"
              error={error && ["TOO_SHORT", "TOO_COMMON", "SAME_AS_EMAIL"].includes(error.code ?? "") ? error.message : null} />
          </>
        )}
      </ScrollBody>
    </FormScreen>
  );
}

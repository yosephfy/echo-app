import React, { useEffect, useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { api, ApiError } from "../../api/client";
import type { Session } from "../../api/types";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { RULES } from "../../lib/rules";
import { Button } from "../../ui/button";
import { Banner, useToast } from "../../ui/feedback";
import { CodeInput } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";

export default function VerifyEmail({ navigation, route }: NativeStackScreenProps<RootParams, "VerifyEmail">) {
  const { email } = route.params;
  const signIn = useAuth((s) => s.signIn);
  const toast = useToast();
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "error">("idle");
  const [error, setError] = useState<ApiError | null>(null);
  const [wait, setWait] = useState<number>(RULES.code.resendSeconds);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify(value: string) {
    setState("checking"); setError(null);
    try {
      const s = await api.post<Session>("/auth/register/verify", { email, code: value });
      await signIn(s.access_token, s.user, { fresh: true });
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(-1, "Something went wrong. Try again."));
      setState("error");
    }
  }

  async function resend() {
    setError(null);
    try {
      await api.post("/auth/register/resend", { email });
      setCode(""); setState("idle"); setWait(RULES.code.resendSeconds);
      toast.show(`New code sent to ${email}`);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "We couldn't send the code. Try again."));
      if (e instanceof ApiError && e.retryAfterSeconds) setWait(e.retryAfterSeconds);
    }
  }

  const expired = error?.code === "CODE_EXPIRED";
  const mm = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`;
  return (
    <FormScreen top={<TopBar title="Verify email" onBack={() => navigation.goBack()} />}
      bottom={<Button label={state === "checking" ? "Verifying…" : "Verify"} variant="primary" block disabled={code.length !== RULES.code.length} loading={state === "checking"} onPress={() => verify(code)} />}>
      <ScrollBody gap={20}>
        <Text variant="display">Check your email</Text>
        <Text tone="muted">We sent a 6-digit code to <Text variant="bodyStrong">{email}</Text>. It can take a minute, so check your spam folder too.</Text>
        {error?.offline ? <Banner text="You're offline. Connect to the internet to verify your email." /> : null}
        <CodeInput value={code} onChange={(v) => { setCode(v); if (state === "error") setState("idle"); }} onComplete={verify}
          state={state === "error" ? "error" : state === "checking" ? "ok" : "idle"} autoFocus />
        {error && !error.offline ? <Text variant="caption" tone="error" style={{ textAlign: "center" }}>{error.message}</Text> : null}
        {expired || wait <= 0 ? (
          <Button label="Send a new code" onPress={resend} style={{ alignSelf: "center" }} />
        ) : (
          <Text variant="caption" style={{ textAlign: "center" }}>Didn't get it? You can ask for a new code in {mm}.</Text>
        )}
        <Button label="Wrong email? Go back" variant="ghost" onPress={() => navigation.goBack()} style={{ alignSelf: "center" }} />
      </ScrollBody>
    </FormScreen>
  );
}

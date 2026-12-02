import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { api, ApiError } from "../../api/client";
import { usePost } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { RULES } from "../../lib/rules";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Field } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { PostCard } from "../../ui/post";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function ReportScreen({ navigation, route }: NativeStackScreenProps<RootParams, "Report">) {
  const { colors } = useTheme();
  const post = usePost(route.params.postId);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<"form" | "sent" | "already">("form");
  const [error, setError] = useState<ApiError | null>(null);

  async function send() {
    setBusy(true); setError(null);
    try {
      await api.post(`/posts/${route.params.postId}/report`, { reason: reason.trim() || undefined });
      setState("sent");
    } catch (e) {
      if (e instanceof ApiError && e.code === "ALREADY_REPORTED") setState("already");
      else setError(e instanceof ApiError ? e : new ApiError(0, "Couldn't send your report. What you wrote is still here."));
    } finally { setBusy(false); }
  }

  if (state === "sent") {
    return (
      <FormScreen top={<TopBar title="Report post" />} bottom={<Button label="Done" variant="primary" block onPress={() => navigation.goBack()} />}>
        <ScrollBody contentContainerStyle={{ alignItems: "center", justifyContent: "center", gap: 14 }}>
          <Icon name="check" size={40} color={colors.primary} />
          <Text variant="title">Report sent</Text>
          <Text tone="muted" style={{ textAlign: "center" }}>We've stored your report. The post stays visible for now, and we can't promise when it will be reviewed.</Text>
        </ScrollBody>
      </FormScreen>
    );
  }
  return (
    <FormScreen top={<TopBar title="Report post" onBack={() => navigation.goBack()} />}
      bottom={<Button label={state === "already" ? "Report sent" : busy ? "Sending…" : error ? "Send again" : "Send report"} variant="primary" block disabled={state === "already"} loading={busy} onPress={send} />}>
      <ScrollBody>
        {state === "already" ? <Banner text="You already reported this post. A post can be reported once." /> : null}
        {error?.offline ? <Banner text="You're offline. Connect to the internet to send your report." /> : error ? <Banner tone="error" text="Couldn't send your report. What you wrote is still here." /> : null}
        {post.data ? <PostCard post={post.data} actions={{}} /> : null}
        <Field label="What's wrong with this post?" hint="Optional. Your words help us understand." value={reason} onChangeText={setReason} multiline placeholder="Write what you saw"
          maxLength={RULES.report.reasonMax} counter={`${reason.length} / ${RULES.report.reasonMax}`} disabled={state === "already"} />
        <Banner text="Your report is stored. It doesn't remove the post right away, and we can't say when it will be looked at." />
      </ScrollBody>
    </FormScreen>
  );
}

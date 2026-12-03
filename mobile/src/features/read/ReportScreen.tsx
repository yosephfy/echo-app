import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { View } from "react-native";
import { api, ApiError } from "../../api/client";
import { usePost } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { RULES } from "../../lib/rules";
import { Button, IconButton } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Field } from "../../ui/inputs";
import { ScrollBody, TitleBar } from "../../ui/layout";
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
      <FormScreen top={<TitleBar title="Report post" />} bottom={<Button label="Done" variant="primary" block onPress={() => navigation.goBack()} />}>
        <ScrollBody contentContainerStyle={{ alignItems: "center", justifyContent: "center", gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={28} color={colors.primaryInk} /></View>
          <Text variant="title">Report sent</Text>
          <Text tone="muted" style={{ textAlign: "center" }}>We've stored your report. The post stays visible for now, and we can't promise when it will be reviewed.</Text>
        </ScrollBody>
      </FormScreen>
    );
  }
  return (
    <FormScreen top={<TitleBar title="Report post" right={<IconButton label="Close" onPress={() => navigation.goBack()}><Icon name="close" color={colors.ink} /></IconButton>} />}
      bottom={<Button label={state === "already" ? "Report sent" : busy ? "Sending…" : error ? "Send again" : "Send report"} variant="primary" block disabled={state === "already"} loading={busy} onPress={send} />}>
      <ScrollBody>
        {state === "already" ? <Banner text="You already reported this post. A post can be reported once." /> : null}
        {error?.offline ? <Banner text="You're offline. Connect to the internet to send your report." /> : error ? <Banner tone="error" text="Couldn't send your report. What you wrote is still here." /> : null}
        {post.data ? <PostCard post={post.data} actions={{}} /> : null}
        {state === "already" ? <Text variant="label">Your report</Text> : (
          <View style={{ gap: 2 }}><Text variant="label">What's wrong with this post?</Text><Text variant="caption">Optional. Your words help us understand.</Text></View>
        )}
        <Field value={reason} onChangeText={setReason} multiline placeholder="Write what you saw" accessibilityLabel="What's wrong with this post?"
          maxLength={RULES.report.reasonMax} counter={state === "already" ? undefined : `${reason.length} / ${RULES.report.reasonMax}`} disabled={state === "already"} />
        {state === "already" ? null : <Banner text="Your report is stored. It doesn't remove the post right away, and we can't say when it will be looked at." />}
      </ScrollBody>
    </FormScreen>
  );
}

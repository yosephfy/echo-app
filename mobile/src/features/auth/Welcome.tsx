import React, { useEffect } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Ripple } from "../../ui/icons";
import { Screen } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export function NoticeBanner() {
  const notice = useAuth((s) => s.notice);
  if (notice === "SESSION_ENDED") return <Banner text="Your session ended. Sign in again to keep going." />;
  if (notice === "ACCOUNT_DELETED") return <Banner text="Your account was deleted. Everything linked to it was removed." />;
  return null;
}

export default function Welcome({ navigation }: NativeStackScreenProps<RootParams, "Welcome">) {
  const { colors } = useTheme();
  const notice = useAuth((s) => s.notice);
  // A session that ended returns straight to Sign in, where the notice is shown (Auth.Notices).
  useEffect(() => { if (notice === "SESSION_ENDED") navigation.navigate("SignIn"); }, [notice, navigation]);
  return (
    <Screen>
      <View style={{ flex: 1, padding: 24, justifyContent: "center", alignItems: "center", gap: 20 }}>
        {notice === "ACCOUNT_DELETED" ? <View style={{ alignSelf: "stretch" }}><NoticeBanner /></View> : null}
        <View style={{ alignItems: "center", gap: 8 }}>
          <Ripple size={96} color={colors.primary} />
          <Text variant="display">Echo</Text>
        </View>
        <Text variant="voice" style={{ textAlign: "center" }}>One post a day. Read what other people put down, and answer in your own words.</Text>
      </View>
      <View style={{ padding: 16, gap: 10 }}>
        <Button label="Create account" variant="primary" block onPress={() => navigation.navigate("SignUp")} />
        <Button label="Sign in" block onPress={() => navigation.navigate("SignIn")} />
      </View>
    </Screen>
  );
}

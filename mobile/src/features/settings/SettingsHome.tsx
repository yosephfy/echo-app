import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Linking, View } from "react-native";
import { BASE_URL } from "../../api/client";
import { useRelations } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { notificationsBlocked, remindersEnabled, scheduleNextPostReminder, setRemindersEnabled } from "../../lib/reminders";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Segmented, Toggle } from "../../ui/inputs";
import { Row, ScrollBody, Screen, Section, TopBar } from "../../ui/layout";
import { ConfirmSheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { ThemePref, useTheme } from "../../ui/theme";
import { useCooldown } from "../../api/queries";
import { clearDraft } from "../write/draft";

export default function SettingsHome({ navigation }: NativeStackScreenProps<RootParams, "Settings">) {
  const { pref, setPref } = useTheme();
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const relations = useRelations();
  const cooldown = useCooldown();
  const [on, setOn] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => { remindersEnabled().then(setOn); notificationsBlocked().then(setBlocked); }, []);

  async function toggle(v: boolean) {
    setOn(v);
    await setRemindersEnabled(v);
    if (v && cooldown.data?.nextPostAt) await scheduleNextPostReminder(new Date(cooldown.data.nextPostAt));
    setBlocked(await notificationsBlocked());
  }

  return (
    <Screen>
      <TopBar title="Settings" onBack={() => navigation.goBack()} />
      <ScrollBody gap={8}>
        <Section title="Sign-in" />
        <Row label="Password" onPress={() => navigation.navigate("Password")} />
        <Text variant="caption">Signed in as {user?.email}. Your email can't be changed.</Text>
        <Section title="On this device" />
        <Row label="Reminder when my next post opens" end={<Toggle label="Reminder when my next post opens" value={on} onValueChange={toggle} disabled={blocked} />} />
        <Text variant="caption">Sent from this device at 24 hours. Nothing is sent from a server.</Text>
        {blocked ? (
          <View style={{ gap: 8 }}>
            <Banner text="Echo can't remind you. Notifications are off for Echo in your device settings." />
            <Button label="Open Settings" size="sm" onPress={() => Linking.openSettings()} />
          </View>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52 }}>
          <Text variant="bodyStrong">Appearance</Text>
          <Segmented<ThemePref> value={pref} onChange={setPref} options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
        </View>
        <Section title="People" />
        <Row label="Muted and blocked" value={relations.data ? String(relations.data.items.length) : undefined} onPress={() => navigation.navigate("Blocked")} />
        <Section title="Echo" />
        <Row label="Help" onPress={() => navigation.navigate("Help")} />
        <Row label="About" onPress={() => navigation.navigate("About")} />
        <Row label="Terms" onPress={() => Linking.openURL(`${BASE_URL}/legal/terms`)} />
        <Row label="Privacy Policy" onPress={() => Linking.openURL(`${BASE_URL}/legal/privacy`)} />
        <Row label="Sign out" onPress={() => setConfirm(true)} end={<View />} />
        <Row label="Delete account" danger onPress={() => navigation.navigate("DeleteAccount")} end={<View />} />
        <Text variant="caption" style={{ textAlign: "center", marginTop: 8 }}>Echo version 1.0.0</Text>
      </ScrollBody>
      <ConfirmSheet visible={confirm} title="Sign out of Echo?" message="The draft on this device will be cleared. You can sign back in with your email and password."
        confirmLabel={signingOut ? "Signing out…" : "Sign out"} loading={signingOut}
        onConfirm={async () => { setSigningOut(true); if (user) await clearDraft(user.id); await signOut(); }} onCancel={() => setConfirm(false)} />
    </Screen>
  );
}

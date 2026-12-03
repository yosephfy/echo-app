import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { api, ApiError } from "../../api/client";
import type { Me } from "../../api/types";
import { useAuth } from "../../lib/auth";
import { Avatar, AVATAR_IDS } from "../../ui/avatar";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { ScrollBody } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Icon } from "../../ui/icons";
import { Sheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

/** Profile setup right after sign-up (Onboarding.Profile): roll a handle, change the avatar, or skip. */
export default function Onboarding() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user)!;
  const setUser = useAuth((s) => s.setUser);
  const finish = useAuth((s) => s.finishOnboarding);
  const [roll, setRoll] = useState<{ handle: string; token: string } | null>(null);
  const [rolling, setRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [picked, setPicked] = useState(user.avatarId);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [error, setError] = useState<{ kind: "roll" | "avatar" | "save"; offline: boolean } | null>(null);
  const handle = roll?.handle ?? user.handle;
  const fail = (kind: "roll" | "avatar" | "save", e: unknown) => setError({ kind, offline: e instanceof ApiError && e.offline });

  async function rollHandle() {
    setRolling(true); setError(null);
    try { setRoll(await api.post<{ handle: string; token: string }>("/users/me/handle/roll")); }
    catch (e) { fail("roll", e); }
    finally { setRolling(false); }
  }

  async function useAvatar() {
    setSavingAvatar(true); setError(null);
    try { setUser(await api.patch<Me>("/users/me/avatar", { avatarId: picked })); setSheet(false); }
    catch (e) { setSheet(false); fail("avatar", e); }
    finally { setSavingAvatar(false); }
  }

  async function next() {
    setBusy(true); setError(null);
    try {
      if (roll) setUser(await api.post<Me>("/users/me/handle/confirm", { token: roll.token }));
      await finish();
    } catch (e) { fail("save", e); setBusy(false); }
  }

  const offline = error?.offline;
  return (
    <FormScreen top={null}
      bottom={(
        <>
          <Button label="Continue" variant="primary" block loading={busy} disabled={rolling} onPress={next} />
          <Button label="Skip for now" variant="ghost" block onPress={() => void finish()} />
        </>
      )}>
      <ScrollBody contentContainerStyle={{ alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 24 }}>
        <View style={{ gap: 8, alignItems: "center" }}>
          <Text variant="display" style={{ textAlign: "center" }}>You're in</Text>
          <Text tone="muted" style={{ textAlign: "center" }}>We picked a handle and an avatar for you. You can't type a handle, but you can roll until you like one.</Text>
        </View>
        {offline ? <Banner style={{ alignSelf: "stretch" }} text="You're offline. You can roll a handle or change your avatar once you're back online." />
          : error?.kind === "roll" ? <Banner tone="error" style={{ alignSelf: "stretch" }} text="Couldn't roll a new handle. Try again." />
          : error?.kind === "avatar" ? <Banner tone="error" style={{ alignSelf: "stretch" }} text="Your avatar didn't save. Try again or skip it." />
          : error?.kind === "save" ? <Banner tone="error" style={{ alignSelf: "stretch" }} text="Couldn't save your handle. Try again or skip it." /> : null}
        <Avatar id={user.avatarId} size={96} />
        <Text variant="title" style={{ fontSize: 28, lineHeight: 32, opacity: rolling ? 0.3 : 1 }}>{handle}</Text>
        <View style={{ alignItems: "center", gap: 10 }}>
          <Button label={rolling ? "Rolling…" : "Roll a new handle"} icon="dice" onPress={rollHandle} disabled={rolling || offline} />
          <Button label="Change avatar" onPress={() => { setPicked(user.avatarId); setSheet(true); }} disabled={rolling || offline} />
        </View>
        <Text variant="caption" style={{ textAlign: "center" }}>You can roll a new handle or change your avatar later, from You.</Text>
      </ScrollBody>
      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <View style={{ gap: 4 }}>
          <Text variant="title">Choose your avatar</Text>
          <Text variant="caption">Pick one from the list. You can change it any time.</Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 22, justifyContent: "space-between", paddingBottom: 8 }}>
          {AVATAR_IDS.map((id) => (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Avatar ${id}`} accessibilityState={{ selected: id === picked }}
              onPress={() => setPicked(id)} style={{ width: "25%", alignItems: "center" }}>
              <View style={{ borderRadius: 999, padding: 3, borderWidth: 2, borderColor: id === picked ? colors.primary : "transparent" }}>
                <Avatar id={id} size={60} />
                {id === picked ? (
                  <View style={{ position: "absolute", right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
                    <Icon name="check" size={12} color={colors.onPrimary} strokeWidth={3} />
                  </View>
                ) : null}
              </View>
              {id === user.avatarId ? <Text variant="small" tone="muted" style={{ fontSize: 11, marginTop: 2 }}>Current</Text> : null}
            </Pressable>
          ))}
        </View>
        <Button label={savingAvatar ? "Saving…" : "Use this avatar"} variant="primary" block loading={savingAvatar} disabled={picked === user.avatarId} onPress={useAvatar} />
        <Button label="Cancel" variant="ghost" block onPress={() => setSheet(false)} />
      </Sheet>
    </FormScreen>
  );
}

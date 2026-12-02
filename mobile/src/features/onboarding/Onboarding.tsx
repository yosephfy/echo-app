import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { api, ApiError } from "../../api/client";
import type { Me } from "../../api/types";
import { useAuth } from "../../lib/auth";
import { Avatar, AVATAR_IDS } from "../../ui/avatar";
import { Button } from "../../ui/button";
import { Banner } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { ScrollBody } from "../../ui/layout";
import { FormScreen } from "../../ui/screens";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { TopBar } from "../../ui/layout";

export default function Onboarding() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user)!;
  const setUser = useAuth((s) => s.setUser);
  const finish = useAuth((s) => s.finishOnboarding);
  const [avatarId, setAvatarId] = useState(user.avatarId);
  const [roll, setRoll] = useState<{ handle: string; token: string } | null>(null);
  const [rolling, setRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const handle = roll?.handle ?? user.handle;

  async function rollHandle() {
    setRolling(true); setError(null);
    try { setRoll(await api.post<{ handle: string; token: string }>("/users/me/handle/roll")); }
    catch (e) { setError(e instanceof ApiError ? e : new ApiError(0, "Couldn't roll a new handle. Try again.")); }
    finally { setRolling(false); }
  }

  async function next() {
    setBusy(true); setError(null);
    try {
      let me: Me = user;
      if (avatarId !== user.avatarId) me = await api.patch<Me>("/users/me/avatar", { avatarId });
      if (roll) me = await api.post<Me>("/users/me/handle/confirm", { token: roll.token });
      setUser(me);
      await finish();
    } catch (e) { setError(e instanceof ApiError ? e : new ApiError(0, "Couldn't save. Try again.")); setBusy(false); }
  }

  return (
    <FormScreen top={<TopBar title="Your profile" />}
      bottom={<Button label="Continue" variant="primary" block loading={busy} onPress={next} />}>
      <ScrollBody gap={20}>
        <Text variant="display">This is you on Echo</Text>
        <Text tone="muted">Posts show a handle and an avatar, never your name or email. Roll a new handle as often as you like.</Text>
        {error?.offline ? <Banner text="You're offline. Connect to the internet to save your profile." /> : error ? <Banner tone="error" text={error.message} /> : null}
        <View style={{ alignItems: "center", gap: 10 }}>
          <Avatar id={avatarId} size={96} />
          <Text variant="title">{handle}</Text>
          <Button label={rolling ? "Rolling…" : "Roll a new handle"} onPress={rollHandle} loading={rolling} size="sm" />
        </View>
        <Text variant="section">Choose an avatar</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
          {AVATAR_IDS.map((id) => (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Avatar ${id}`} accessibilityState={{ selected: id === avatarId }}
              onPress={() => setAvatarId(id)}
              style={{ padding: 3, borderRadius: 999, borderWidth: 2, borderColor: id === avatarId ? colors.primary : "transparent" }}>
              <Avatar id={id} size={56} />
              {id === avatarId ? (
                <View style={{ position: "absolute", right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="check" size={12} color={colors.onPrimary} strokeWidth={3} />
                </View>
              ) : null}
            </Pressable>
          ))}
        </View>
      </ScrollBody>
    </FormScreen>
  );
}

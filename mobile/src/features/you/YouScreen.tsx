import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { api, ApiError, errorText } from "../../api/client";
import { useCooldown, useMyPosts, useSaved } from "../../api/queries";
import type { Me } from "../../api/types";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { clockTime } from "../../lib/time";
import { RULES } from "../../lib/rules";
import { Avatar, AVATAR_IDS } from "../../ui/avatar";
import { Button, IconButton } from "../../ui/button";
import { Banner, EmptyState, useToast } from "../../ui/feedback";
import { Icon, Ripple } from "../../ui/icons";
import { Field, Segmented } from "../../ui/inputs";
import { Screen, TitleBar } from "../../ui/layout";
import { Sheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { font, radius } from "../../ui/tokens";
import { PostList } from "../read/FeedScreen";

export function useProfileEdits() {
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.setUser);
  const toast = useToast();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<Me>, message: string) {
    setBusy(true); setError(null);
    try { setUser(await fn()); void qc.invalidateQueries(); toast.show(message); return true; }
    catch (e) { setError(e instanceof ApiError ? e : new ApiError(0, "Couldn't save that change. Nothing was changed.")); return false; }
    finally { setBusy(false); }
  }
  return { busy, error, setError, run };
}

export default function YouScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParams>>();
  const me = useAuth((s) => s.user)!;
  const cooldown = useCooldown();
  const [tab, setTab] = useState<"posts" | "saved">("posts");
  const posts = useMyPosts();
  const saved = useSaved();
  const edits = useProfileEdits();
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [roll, setRoll] = useState<{ handle: string; token: string } | null>(null);
  const [rollOpen, setRollOpen] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [editBio, setEditBio] = useState(false);
  const [bio, setBio] = useState(me.bio ?? "");

  async function doRoll() {
    setRolling(true); edits.setError(null);
    try { setRoll(await api.post<{ handle: string; token: string }>("/users/me/handle/roll")); setRollOpen(true); }
    catch (e) { edits.setError(e instanceof ApiError ? e : new ApiError(0, "Couldn't roll a new handle.")); }
    finally { setRolling(false); }
  }

  const opens = cooldown.data?.nextPostAt ? new Date(cooldown.data.nextPostAt) : null;
  const header = (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: "center", gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change avatar" onPress={() => setAvatarOpen(true)}>
          <Avatar id={me.avatarId} size={96} />
          <View style={{ position: "absolute", right: -2, bottom: -2, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.lineStrong, alignItems: "center", justifyContent: "center", boxShadow: colors.sh1 }}>
            <Icon name="pencil" size={16} color={colors.ink} />
          </View>
        </Pressable>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text variant="title" style={{ fontSize: 28, lineHeight: 32 }}>{me.handle}</Text>
          <IconButton label="Roll a new handle" size={40} onPress={doRoll}><Icon name="dice" size={22} color={colors.primaryInk} /></IconButton>
        </View>
        {editBio ? (
          <View style={{ alignSelf: "stretch", gap: 8 }}>
            <Field value={bio} onChangeText={setBio} multiline maxLength={RULES.bio.max} counter={`${bio.length} / ${RULES.bio.max}`} placeholder="A line about yourself" />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button label="Save" variant="primary" size="sm" loading={edits.busy} onPress={async () => { if (await edits.run(() => api.patch<Me>("/users/me/profile", { bio }), "Profile updated")) setEditBio(false); }} />
              <Button label="Cancel" variant="ghost" size="sm" onPress={() => { setBio(me.bio ?? ""); setEditBio(false); }} />
            </View>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={me.bio ? `Bio: ${me.bio}. Edit` : "Add a line about yourself"} onPress={() => setEditBio(true)}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: 300 }}>
            <Text tone={me.bio ? "muted" : "primary"} style={{ fontSize: 15, textAlign: "center", fontFamily: me.bio ? undefined : font.sansSemi }}>{me.bio || "Add a line about yourself"}</Text>
            {me.bio ? <Icon name="pencil" size={14} color={colors.ink2} /> : null}
          </Pressable>
        )}
        {edits.error && !edits.error.offline ? <Banner tone="error" style={{ alignSelf: "stretch" }} text="Couldn't save that change. Nothing was changed." /> : null}
      </View>
      {tab === "posts" && cooldown.data ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.primarySoft, borderRadius: radius.lg, paddingVertical: 10, paddingHorizontal: 14 }}>
          <Ripple size={28} color={colors.primary} />
          <Text variant="label">{opens ? `Your next post opens at ${clockTime(opens)}` : "You can post now"}</Text>
        </View>
      ) : null}
      <View style={{ alignSelf: "flex-start" }}>
        <Segmented value={tab} onChange={setTab} options={[{ value: "posts", label: "Posts" }, { value: "saved", label: "Saved" }]} />
      </View>
    </View>
  );

  return (
    <Screen edges={["top"]}>
      <TitleBar title="You" right={<IconButton label="Settings" onPress={() => navigation.navigate("Settings")}><Icon name="gear" color={colors.ink} /></IconButton>} />
      <PostList query={tab === "posts" ? posts : saved} header={header}
        offlineText={tab === "posts" ? "You're offline. Changes to your profile need a connection." : "You're offline. Showing what's saved on this device."}
        empty={tab === "posts"
          ? <EmptyState plain title="You haven't posted yet" body="When you have something to put down, tap the + button." />
          : <EmptyState plain title="Nothing saved yet" body="Tap the bookmark on a post to keep it here. Only you can see what you save." />} />
      <Sheet visible={avatarOpen} onClose={() => setAvatarOpen(false)}>
        <Text variant="title">Choose an avatar</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
          {AVATAR_IDS.map((id) => (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Avatar ${id}`} accessibilityState={{ selected: id === me.avatarId }}
              onPress={async () => { if (await edits.run(() => api.patch<Me>("/users/me/avatar", { avatarId: id }), "Avatar changed")) setAvatarOpen(false); }}
              style={{ padding: 3, borderRadius: 999, borderWidth: 2, borderColor: id === me.avatarId ? colors.primary : "transparent" }}>
              <Avatar id={id} size={56} />
            </Pressable>
          ))}
        </View>
        {edits.error ? <Banner tone="error" text={edits.error.offline ? "You're offline. Connect to change your avatar." : "Avatar didn't save. Try again."} /> : null}
      </Sheet>
      <Sheet visible={rollOpen && !!roll} onClose={() => setRollOpen(false)}>
        <Text variant="title">Your new handle</Text>
        <Text tone="muted">Your posts and chats will show this handle everywhere. Nothing changes until you use it.</Text>
        <Text variant="display" style={{ textAlign: "center" }}>{roll?.handle}</Text>
        {edits.error ? <Banner tone="error" text={errorText(edits.error)} /> : null}
        <Button label="Use this handle" variant="primary" block loading={edits.busy} onPress={async () => { if (roll && await edits.run(() => api.post<Me>("/users/me/handle/confirm", { token: roll.token }), "Handle changed")) { setRollOpen(false); setRoll(null); } }} />
        <Button label="Roll again" block loading={rolling} onPress={doRoll} />
        <Button label="Cancel" variant="ghost" block onPress={() => setRollOpen(false)} />
      </Sheet>
    </Screen>
  );
}

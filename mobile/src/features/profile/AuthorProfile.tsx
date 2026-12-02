import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { api, ApiError, errorText } from "../../api/client";
import { useAuthorPosts, useAuthorProfile } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { joinedMonth } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { Button, IconButton } from "../../ui/button";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Screen, TopBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { radius } from "../../ui/tokens";
import { PostList } from "../read/FeedScreen";
import { SafetySheets, useRelationMutations } from "../safety/relations";

export default function AuthorProfile({ navigation, route }: NativeStackScreenProps<RootParams, "Author">) {
  const { handle } = route.params;
  const { colors } = useTheme();
  const qc = useQueryClient();
  const me = useAuth((s) => s.user);
  const profile = useAuthorProfile(handle);
  const posts = useAuthorPosts(handle);
  const { clear } = useRelationMutations();
  const [menu, setMenu] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const p = profile.data;

  if (profile.isError && profile.error instanceof ApiError && profile.error.status === 404) {
    return <Screen><TopBar title="Profile" onBack={() => navigation.goBack()} /><EmptyState title="This profile isn't available" body="The account may have been deleted." action="Back" onAction={() => navigation.goBack()} /></Screen>;
  }
  if (profile.isError) {
    return <Screen><TopBar title="Profile" onBack={() => navigation.goBack()} /><EmptyState error title="Couldn't load this profile" action="Try again" onAction={() => profile.refetch()} /></Screen>;
  }

  async function message() {
    if (!p) return;
    setOpening(true); setError(null);
    try {
      const c = await api.post<{ id: string; peer: { id: string; handle: string; avatarId: string } }>("/chats/start", { peerUserId: p.id });
      navigation.navigate("ChatThread", { id: c.id, peerId: c.peer.id, peerHandle: c.peer.handle, peerAvatarId: c.peer.avatarId });
    } catch (e) { setError(errorText(e)); } finally { setOpening(false); }
  }

  const header = !p ? <View style={{ alignItems: "center", gap: 12 }}><Skeleton width={88} height={88} round /><Skeleton width={140} height={20} /></View> : (
    <View style={{ alignItems: "center", gap: 10 }}>
      {p.relation === "BLOCK" ? <Banner style={{ alignSelf: "stretch" }} text={`You blocked ${p.handle}. Their posts are hidden and neither of you can message the other.`} /> : null}
      <Avatar id={p.avatarId} size={88} />
      <Text variant="title" style={{ fontSize: 26 }}>{p.handle}</Text>
      <Text tone="muted">Joined {joinedMonth(p.joinedAt)}</Text>
      {p.bio ? <Text style={{ textAlign: "center" }}>{p.bio}</Text> : null}
      {p.moodWords.length ? (
        <View style={{ alignItems: "center", gap: 6 }}>
          <Text variant="caption">Words they use</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
            {p.moodWords.map((w) => (
              <Pressable key={w} accessibilityRole="button" onPress={() => navigation.navigate("Topic", { kind: "mood", value: w })}
                style={{ backgroundColor: colors.sunk, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5 }}><Text variant="label">{w}</Text></Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {p.id !== me?.id ? (
        p.relation === "BLOCK"
          ? <Button label="Unblock" loading={clear.isPending} onPress={() => clear.mutate({ user: p, kind: "BLOCK" }, { onSuccess: () => void qc.invalidateQueries() })} />
          : <Button label="Message" variant="primary" loading={opening} onPress={message} />
      ) : null}
      {p.relation === "MUTE" ? <Text variant="caption">Their posts are hidden from you.</Text> : null}
      {error ? <Banner tone="error" text={error} style={{ alignSelf: "stretch" }} /> : null}
    </View>
  );

  return (
    <Screen>
      <TopBar title={handle} onBack={() => navigation.goBack()}
        right={p && p.id !== me?.id ? <IconButton label="More" onPress={() => setMenu(true)}><Icon name="more" color={colors.ink} /></IconButton> : null} />
      {p?.relation === "BLOCK" ? <View style={{ padding: 16 }}>{header}</View> : (
        <PostList query={posts} header={header} empty={<EmptyState title="No posts yet" body={`${handle} hasn't published anything.`} />} />
      )}
      {p ? <SafetySheets person={{ id: p.id, handle: p.handle }} open={menu} onClose={() => setMenu(false)} onDone={() => { void qc.invalidateQueries(); }} /> : null}
    </Screen>
  );
}

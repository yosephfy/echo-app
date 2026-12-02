import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect } from "react";
import { FlatList, Pressable, View } from "react-native";
import { ApiError } from "../../api/client";
import { useConversations } from "../../api/queries";
import { onSocket } from "../../api/socket";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { shortAgo } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { Button } from "../../ui/button";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { Screen } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function MessagesList() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParams>>();
  const qc = useQueryClient();
  const me = useAuth((s) => s.user);
  const q = useConversations();
  const items = q.data?.items ?? [];
  const offline = q.isError && q.error instanceof ApiError && q.error.offline && items.length > 0;

  useEffect(() => onSocket("conversation:updated", () => { void qc.invalidateQueries({ queryKey: ["chats"] }); }), [qc]);

  return (
    <Screen edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, minHeight: 56 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Messages</Text>
        <Button label="New message" size="sm" onPress={() => navigation.navigate("NewChat")} />
      </View>
      {q.isLoading ? <View style={{ padding: 16, gap: 16 }}><Skeleton height={44} /><Skeleton height={44} /><Skeleton height={44} /></View>
        : q.isError && !items.length ? <EmptyState error title="Couldn't load chats" body="Check your connection and try again." action="Try again" onAction={() => q.refetch()} />
        : (
          <FlatList data={items} keyExtractor={(c) => c.id}
            ListHeaderComponent={offline ? <View style={{ padding: 16 }}><Banner text="You're offline. Showing chats saved on this device." /></View> : undefined}
            ListEmptyComponent={<EmptyState title="No conversations yet" body="Start a chat from someone's profile, or write a message to a person you find." action="New message" onAction={() => navigation.navigate("NewChat")} />}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate("ChatThread", { id: item.id, peerId: item.peer?.id, peerHandle: item.peer?.handle, peerAvatarId: item.peer?.avatarId })}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Avatar id={item.peer?.avatarId ?? "a01"} size={48} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{item.peer?.handle ?? "Deleted account"}</Text>
                  <Text tone={item.unread ? "ink" : "muted"} numberOfLines={1} style={{ fontWeight: item.unread ? "600" : "400" }}>
                    {item.last ? `${item.last.authorId === me?.id ? "You: " : ""}${item.last.hasPhoto && !item.last.body ? "Photo" : item.last.body}` : ""}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 6 }}>
                  <Text variant="small" tone="muted">{item.last ? shortAgo(item.last.createdAt) : ""}</Text>
                  {item.unread > 0 ? (
                    <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
                      <Text variant="small" style={{ color: colors.onPrimary, fontWeight: "700" }}>{item.unread}</Text>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            )} />
        )}
    </Screen>
  );
}

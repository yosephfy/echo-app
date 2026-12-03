import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useOffline } from "../../lib/useOffline";
import { useConversations } from "../../api/queries";
import { onSocket } from "../../api/socket";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { chatTime } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { IconButton } from "../../ui/button";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { SearchField } from "../../ui/inputs";
import { Screen, TitleBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { font } from "../../ui/tokens";

export default function MessagesList() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParams>>();
  const qc = useQueryClient();
  const me = useAuth((s) => s.user);
  const q = useConversations();
  const all = q.data?.items ?? [];
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const items = useMemo(() => (term ? all.filter((c) => (c.peer?.handle ?? "").toLowerCase().includes(term) || (c.last?.body ?? "").toLowerCase().includes(term)) : all), [all, term]);
  const isOffline = useOffline();
  const offline = isOffline && !!q.data;

  useEffect(() => onSocket("conversation:updated", () => { void qc.invalidateQueries({ queryKey: ["chats"] }); }), [qc]);

  return (
    <Screen edges={["top"]}>
      <TitleBar title="Messages" right={<IconButton label="New message" disabled={isOffline} onPress={() => navigation.navigate("NewChat")}><Icon name="plus" color={colors.ink} /></IconButton>} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 4 }}><SearchField value={search} onChangeText={setSearch} placeholder="Search by handle or message…" /></View>
      {q.isLoading ? <View style={{ padding: 16, gap: 16 }}><Skeleton height={44} /><Skeleton height={44} /><Skeleton height={44} /></View>
        : q.isError && !all.length ? <EmptyState error title="Couldn't load chats" body="Check your connection and try again." action="Try again" onAction={() => q.refetch()} />
        : (
          <FlatList data={items} keyExtractor={(c) => c.id}
            ListHeaderComponent={offline ? <View style={{ padding: 16 }}><Banner text="You're offline. Showing conversations saved on this device." /></View> : undefined}
            ListEmptyComponent={term ? <EmptyState title={`Nothing for "${search.trim()}"`} body="Try a handle, or a word from a message." /> : <EmptyState title="No conversations yet" body="Tap the + button to start a new chat." />}
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate("ChatThread", { id: item.id, peerId: item.peer?.id, peerHandle: item.peer?.handle, peerAvatarId: item.peer?.avatarId })}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Avatar id={item.peer?.avatarId ?? "a01"} size={44} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{item.peer?.handle ?? "Deleted account"}</Text>
                  <Text tone={item.unread ? "ink" : "muted"} numberOfLines={1} style={{ fontSize: 14, fontFamily: item.unread ? font.sansSemi : font.sans }}>
                    {item.last ? `${item.last.authorId === me?.id ? "You: " : ""}${item.last.hasPhoto && !item.last.body ? "Photo" : item.last.body}` : ""}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 6 }}>
                  <Text variant="small" tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{item.last ? chatTime(item.last.createdAt) : ""}</Text>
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

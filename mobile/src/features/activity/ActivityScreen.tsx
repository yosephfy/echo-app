import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useOffline } from "../../lib/useOffline";
import React, { useEffect } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";
import { api } from "../../api/client";
import { useActivity } from "../../api/queries";
import type { ActivityItem } from "../../api/types";
import type { RootParams } from "../../app/types";
import { shortAgo } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Screen, TopBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

function Item({ item, onPress }: { item: ActivityItem; onPress: () => void }) {
  const { colors } = useTheme();
  const handle = item.actor?.handle ?? "";
  const line =
    item.type === "reply" ? [handle, " replied to your post"]
    : item.type === "helpful" ? [handle, " marked your reply helpful"]
    : [`${item.count} ${item.count === 1 ? "person" : "people"}`, item.target === "post" ? " liked your post" : " liked your reply"];
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={{ flexDirection: "row", gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: item.isNew ? colors.primarySoft : "transparent" }}>
      {item.type === "likes" ? (
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.likeSoft, alignItems: "center", justifyContent: "center" }}>
          <Icon name="like" size={22} color={colors.like} fill={colors.like} />
        </View>
      ) : <Avatar id={item.actor!.avatarId} size={44} />}
      <View style={{ flex: 1, gap: 4 }}>
        <Text><Text variant="bodyStrong">{line[0]}</Text>{line[1]}</Text>
        <Text variant="voice" tone="muted" numberOfLines={2} style={{ fontSize: 14, lineHeight: 20 }}>{item.snippet}</Text>
        {item.type === "helpful" ? <Text variant="label" tone="primary">Helpful to the author</Text> : null}
      </View>
      <Text variant="small" tone="muted">{shortAgo(item.at)}</Text>
    </Pressable>
  );
}

export default function ActivityScreen({ navigation }: NativeStackScreenProps<RootParams, "Activity">) {
  const qc = useQueryClient();
  const q = useActivity();
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const offline = useOffline() && !!q.data;

  // Opening the screen marks everything seen; items keep their "new" wash until it closes.
  useEffect(() => {
    if (!q.isSuccess) return;
    const t = setTimeout(() => {
      api.post("/activity/seen").then(() => qc.invalidateQueries({ queryKey: ["activity", "count"] })).catch(() => undefined);
    }, 800);
    return () => clearTimeout(t);
  }, [q.isSuccess, qc]);

  const newItems = items.filter((i) => i.isNew);
  const rest = items.filter((i) => !i.isNew);
  const rows: ({ kind: "section"; title: string } | { kind: "item"; item: ActivityItem })[] = [
    ...(newItems.length ? [{ kind: "section" as const, title: "New" }, ...newItems.map((item) => ({ kind: "item" as const, item }))] : []),
    ...(rest.length ? [{ kind: "section" as const, title: "Earlier" }, ...rest.map((item) => ({ kind: "item" as const, item }))] : []),
  ];

  return (
    <Screen>
      <TopBar title="Activity" onBack={() => navigation.goBack()} />
      {q.isLoading ? <View style={{ padding: 16, gap: 16 }}><Skeleton height={44} /><Skeleton height={44} /><Skeleton height={44} /></View>
        : q.isError && !items.length ? <EmptyState error title="Couldn't load your activity" body="Check your connection and try again." action="Try again" onAction={() => q.refetch()} />
        : (
          <FlatList data={rows} keyExtractor={(r, i) => (r.kind === "section" ? `s-${r.title}` : r.item.id) + i}
            ListHeaderComponent={offline ? <View style={{ padding: 16 }}><Banner text="You're offline. Showing what's saved on this device." /></View> : undefined}
            ListEmptyComponent={<EmptyState title="Nothing yet" body="When someone replies to you or likes your post, you will see it here." />}
            renderItem={({ item: r }) => r.kind === "section"
              ? <Text variant="section" style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }}>{r.title}</Text>
              : <Item item={r.item} onPress={() => navigation.navigate("PostDetail", { id: r.item.postId })} />}
            onEndReached={() => q.hasNextPage && q.fetchNextPage()}
            ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator style={{ margin: 16 }} /> : undefined} />
        )}
    </Screen>
  );
}

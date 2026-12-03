import { InfiniteData, useQueryClient, UseInfiniteQueryResult } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from "react-native";
import { useOffline } from "../../lib/useOffline";
import { useActivityCount, useFeed, usePostActions } from "../../api/queries";
import { onSocket } from "../../api/socket";
import type { Page, Post, PostImage } from "../../api/types";
import type { RootParams } from "../../app/types";
import { Banner, EmptyState } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Screen } from "../../ui/layout";
import { Segmented } from "../../ui/inputs";
import { Gallery, PostCard, PostCardSkeleton } from "../../ui/post";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export function usePostCardProps(navigation: NativeStackNavigationProp<RootParams>) {
  const { react, cap, save } = usePostActions();
  return (post: Post, openGallery?: (images: PostImage[], i: number) => void) => ({
    post,
    onPress: () => navigation.navigate("PostDetail", { id: post.id, post }),
    onAuthor: () => navigation.navigate("Author", { handle: post.author.handle }),
    onTag: (slug: string) => navigation.navigate("Topic", { kind: "hashtag", value: slug }),
    onMood: (word: string) => navigation.navigate("Topic", { kind: "mood", value: word }),
    onPhoto: (i: number) => openGallery?.(post.images, i),
    actions: {
      onLike: () => react.mutate({ id: post.id, type: "LIKE" }),
      onDislike: () => react.mutate({ id: post.id, type: "DISLIKE" }),
      onCap: () => cap.mutate(post.id),
      onReply: () => navigation.navigate("PostDetail", { id: post.id, post }),
      onSave: () => save.mutate({ id: post.id, saved: !post.me.saved }),
    },
  });
}

export function PostList({ query, empty, header, offlineText = "You're offline. Showing posts saved on this device. Photos load when you tap them." }: { query: UseInfiniteQueryResult<InfiniteData<Page<Post>>, Error>; empty: React.ReactNode; header?: React.ReactNode; offlineText?: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<RootParams>>();
  const [gallery, setGallery] = useState<{ images: PostImage[]; index: number } | null>(null);
  const props = usePostCardProps(navigation);
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const offline = useOffline() && !!query.data;

  if (query.isLoading) return <View style={{ padding: 16, gap: 12 }}>{header}<PostCardSkeleton /><PostCardSkeleton /></View>;
  if (query.isError && !items.length) {
    return <View>{header}<EmptyState error title="Couldn't load posts" body="Check your connection and try again." action="Try again" onAction={() => query.refetch()} /></View>;
  }
  return (
    <>
      <FlatList data={items} keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
        ListHeaderComponent={<View style={{ gap: 12 }}>{offline ? <Banner text={offlineText} /> : null}{header}</View>}
        ListEmptyComponent={<>{empty}</>}
        renderItem={({ item }) => <PostCard {...props(item, (images, index) => setGallery({ images, index }))} />}
        onEndReachedThreshold={0.6} onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
        ListFooterComponent={query.isFetchingNextPage ? <ActivityIndicator style={{ margin: 16 }} /> : undefined}
        refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage} onRefresh={() => void query.refetch()} />} />
      {gallery ? <Gallery images={gallery.images} start={gallery.index} onClose={() => setGallery(null)} /> : null}
    </>
  );
}

export default function FeedScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParams>>();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"recent" | "popular">("recent");
  const feed = useFeed(mode);
  const count = useActivityCount();

  useEffect(() => onSocket("activity:new", () => { void qc.invalidateQueries({ queryKey: ["activity"] }); }), [qc]);
  const n = count.data?.count ?? 0;

  return (
    <Screen edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 8, minHeight: 56 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Read</Text>
        <Segmented value={mode} onChange={setMode} options={[{ value: "recent", label: "Recent" }, { value: "popular", label: "Popular" }]} />
        <Pressable accessibilityRole="button" accessibilityLabel={n ? `Activity, ${n} new` : "Activity"} onPress={() => navigation.navigate("Activity")} hitSlop={8} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
          <Icon name="bell" color={colors.ink} />
          {n > 0 ? (
            <View style={{ position: "absolute", top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.bg }}>
              <Text variant="small" style={{ color: colors.onPrimary, fontWeight: "700", fontSize: 11, lineHeight: 13 }}>{n > 9 ? "9+" : n}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
      {mode === "popular" ? <Text variant="small" tone="muted" style={{ paddingHorizontal: 16 }}>Most talked about in the last 48 hours</Text> : null}
      <PostList query={feed} empty={
        <EmptyState title="Nothing to read yet" body="New posts show up here as people publish them. Explore has topics to start with." action="Open Explore"
          onAction={() => (navigation as any).navigate("Tabs", { screen: "Explore" })} />
      } />
    </Screen>
  );
}

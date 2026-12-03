import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { ApiError } from "../../api/client";
import { useSearch, useSuggestions } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { joinedMonth } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { SearchField } from "../../ui/inputs";
import { Screen, Section, TitleBar } from "../../ui/layout";
import { Gallery, MoodChip, PostCard } from "../../ui/post";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { usePostCardProps } from "../read/FeedScreen";
import type { PostImage } from "../../api/types";

function Row({ children, right, onPress }: { children: React.ReactNode; right?: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>{children}</View>
      {right ? <Text variant="caption" style={{ fontVariant: ["tabular-nums"] }}>{right}</Text> : null}
    </Pressable>
  );
}

function TagText({ slug }: { slug: string }) {
  const { colors } = useTheme();
  return <Text variant="bodyStrong" style={{ color: colors.primaryInk }}>#{slug}</Text>;
}

const posts = (n: number) => `${n.toLocaleString()} ${n === 1 ? "post" : "posts"}`;

export default function ExploreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootParams>>();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [gallery, setGallery] = useState<{ images: PostImage[]; index: number } | null>(null);
  const props = usePostCardProps(navigation);
  const suggestions = useSuggestions();
  const search = useSearch(q);

  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const r = search.data;
  const none = r && !r.moods.length && !r.hashtags.length && !r.people.length && !r.posts.length;
  const offline = (search.error instanceof ApiError && search.error.offline) || (suggestions.error instanceof ApiError && suggestions.error.offline);

  return (
    <Screen edges={["top"]}>
      <TitleBar title="Explore" />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><SearchField value={input} onChangeText={setInput} placeholder="Search posts, hashtags, moods, people" /></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, flexGrow: 1 }}>
        {offline ? <Banner text="Reconnect to search. Posts you've already opened stay available in Read." /> : null}
        {!q ? (
          suggestions.isLoading ? <><Skeleton height={30} /><Skeleton height={30} /></> : suggestions.data ? (
            suggestions.data.hashtags.length ? (
              <>
                <Section title="Trending hashtags" />
                <View>
                  {suggestions.data.hashtags.map((h) => (
                    <Row key={h.slug} right={posts(h.count)} onPress={() => navigation.navigate("Topic", { kind: "hashtag", value: h.slug })}><TagText slug={h.slug} /></Row>
                  ))}
                </View>
                <Text variant="caption">Type a word to find posts, a hashtag, a mood word, or a person.</Text>
              </>
            ) : <EmptyState title="Nothing to explore yet" body="Topics show up here as people write. Try searching for a word or a handle." />
          ) : suggestions.isError && !offline ? <EmptyState error title="Couldn't load Explore" action="Try again" onAction={() => suggestions.refetch()} /> : null
        ) : search.isLoading ? <><Skeleton height={40} /><Skeleton height={40} /></> : search.isError && !offline ? (
          <EmptyState error title="Couldn't search" body="Check your connection and try again." action="Try again" onAction={() => search.refetch()} />
        ) : none ? (
          <EmptyState title={`Nothing for "${q}"`} body="Try a different word, a hashtag, a mood word, or a handle." />
        ) : r ? (
          <>
            {r.moods.length ? <><Section title="Mood words" /><View>{r.moods.map((m) => <Row key={m.word} right={posts(m.count)} onPress={() => navigation.navigate("Topic", { kind: "mood", value: m.word })}><MoodChip word={m.word} /></Row>)}</View></> : null}
            {r.hashtags.length ? <><Section title="Hashtags" /><View>{r.hashtags.map((h) => <Row key={h.slug} right={posts(h.count)} onPress={() => navigation.navigate("Topic", { kind: "hashtag", value: h.slug })}><TagText slug={h.slug} /></Row>)}</View></> : null}
            {r.people.length ? <><Section title="People" /><View>{r.people.map((p) => (
              <Row key={p.id} onPress={() => navigation.navigate("Author", { handle: p.handle })}>
                <Avatar id={p.avatarId} size={32} />
                <View><Text variant="bodyStrong" style={{ fontSize: 15 }}>{p.handle}</Text><Text variant="caption">Joined {joinedMonth(p.joinedAt)}</Text></View>
              </Row>
            ))}</View></> : null}
            {r.posts.length ? <><Section title="Posts" />{r.posts.map((p) => <PostCard key={p.id} {...props(p, (images, index) => setGallery({ images, index }))} />)}</> : null}
          </>
        ) : null}
      </ScrollView>
      {gallery ? <Gallery images={gallery.images} start={gallery.index} onClose={() => setGallery(null)} /> : null}
    </Screen>
  );
}

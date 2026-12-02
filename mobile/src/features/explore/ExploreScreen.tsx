import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { ApiError } from "../../api/client";
import { useSearch, useSuggestions } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { Avatar } from "../../ui/avatar";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { SearchField } from "../../ui/inputs";
import { Screen, Section } from "../../ui/layout";
import { Gallery, PostCard } from "../../ui/post";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { radius } from "../../ui/tokens";
import { usePostCardProps } from "../read/FeedScreen";
import type { PostImage } from "../../api/types";

function Pill({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ backgroundColor: colors.sunk, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8 }}>
      <Text variant="label">{label}</Text>
    </Pressable>
  );
}

function Line({ left, right, onPress, avatar }: { left: string; right?: string; onPress: () => void; avatar?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.line }}>
      {avatar ? <Avatar id={avatar} size={40} /> : null}
      <Text variant="bodyStrong" style={{ flex: 1 }}>{left}</Text>
      {right ? <Text tone="muted">{right}</Text> : null}
    </Pressable>
  );
}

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
      <View style={{ padding: 16, paddingBottom: 8 }}><SearchField value={input} onChangeText={setInput} placeholder="Search moods, hashtags, people, posts" /></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, flexGrow: 1 }}>
        {offline ? <Banner text="Reconnect to search. Posts you've already opened stay available in Read." /> : null}
        {!q ? (
          suggestions.isLoading ? <><Skeleton height={30} /><Skeleton height={30} /></> : suggestions.data ? (
            <>
              <Section title="Mood words" />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {suggestions.data.moods.map((m) => <Pill key={m.word} label={m.word} onPress={() => navigation.navigate("Topic", { kind: "mood", value: m.word })} />)}
              </View>
              <Section title="Hashtags" />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {suggestions.data.hashtags.map((h) => <Pill key={h.slug} label={`#${h.slug}`} onPress={() => navigation.navigate("Topic", { kind: "hashtag", value: h.slug })} />)}
              </View>
              {!suggestions.data.moods.length && !suggestions.data.hashtags.length
                ? <EmptyState title="Nothing to explore yet" body="Topics show up here as people write. Try searching for a word or a handle." /> : null}
            </>
          ) : suggestions.isError && !offline ? <EmptyState error title="Couldn't load Explore" action="Try again" onAction={() => suggestions.refetch()} /> : null
        ) : search.isLoading ? <><Skeleton height={40} /><Skeleton height={40} /></> : search.isError && !offline ? (
          <EmptyState error title="Couldn't search" body="Check your connection and try again." action="Try again" onAction={() => search.refetch()} />
        ) : none ? (
          <EmptyState title={`Nothing for "${q}"`} body="Try a different word, a hashtag, a mood word, or a handle." />
        ) : r ? (
          <>
            {r.moods.length ? <><Section title="Mood words" />{r.moods.map((m) => <Line key={m.word} left={m.word} right={`${m.count} ${m.count === 1 ? "post" : "posts"}`} onPress={() => navigation.navigate("Topic", { kind: "mood", value: m.word })} />)}</> : null}
            {r.hashtags.length ? <><Section title="Hashtags" />{r.hashtags.map((h) => <Line key={h.slug} left={`#${h.slug}`} right={`${h.count} ${h.count === 1 ? "post" : "posts"}`} onPress={() => navigation.navigate("Topic", { kind: "hashtag", value: h.slug })} />)}</> : null}
            {r.people.length ? <><Section title="People" />{r.people.map((p) => <Line key={p.id} left={p.handle} avatar={p.avatarId} onPress={() => navigation.navigate("Author", { handle: p.handle })} />)}</> : null}
            {r.posts.length ? <><Section title="Posts" />{r.posts.map((p) => <PostCard key={p.id} {...props(p, (images, index) => setGallery({ images, index }))} />)}</> : null}
          </>
        ) : null}
      </ScrollView>
      {gallery ? <Gallery images={gallery.images} start={gallery.index} onClose={() => setGallery(null)} /> : null}
    </Screen>
  );
}

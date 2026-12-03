import React, { useState } from "react";
import { FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Intent, Post, PostImage } from "../api/types";
import { shortAgoLabel } from "./labels";
import { Avatar } from "./avatar";
import { Icon } from "./icons";
import { Text } from "./text";
import { useTheme } from "./theme";
import { font, radius } from "./tokens";

export const INTENT_LABEL: Record<Intent, string> = {
  JUST_SHARING: "Just sharing",
  ADVICE: "Looking for advice",
  VENT: "Need to vent",
};

const CAP_NOTE_THRESHOLD = 10;

export function IntentLabel({ intent }: { intent: Intent }) {
  const { colors } = useTheme();
  return (
    <View style={{ borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primarySoft, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text variant="label" tone="primary" style={{ fontSize: 12 }}>{INTENT_LABEL[intent]}</Text>
    </View>
  );
}

export function MoodChip({ word, onPress }: { word: string; onPress?: () => void }) {
  const { colors } = useTheme();
  const body = (
    <View style={{ alignSelf: "flex-start", height: 26, justifyContent: "center", backgroundColor: colors.sunk, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.full, paddingHorizontal: 11 }}>
      <Text variant="label">{word}</Text>
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`Mood ${word}`} onPress={onPress}>{body}</Pressable> : body;
}

/** People's words in the serif; hashtags stay plain text, set apart by face, weight and colour. */
export function RichText({ text, onTag, style }: { text: string; onTag?: (slug: string) => void; style?: { fontSize?: number; lineHeight?: number } }) {
  const { colors } = useTheme();
  const parts = text.split(/(#[\p{L}\p{N}_]{1,40})/u);
  return (
    <Text variant="voice" style={style}>
      {parts.map((p, i) =>
        /^#[\p{L}\p{N}_]+$/u.test(p) ? (
          <Text key={i} onPress={onTag ? () => onTag(p.slice(1).toLowerCase()) : undefined}
            style={{ fontFamily: font.sansSemi, fontSize: style?.fontSize ?? 19, color: colors.primaryInk }}>{p}</Text>
        ) : <React.Fragment key={i}>{p}</React.Fragment>,
      )}
    </Text>
  );
}

export function PhotoStrip({ images, onPress }: { images: PostImage[]; onPress?: (index: number) => void }) {
  const { colors } = useTheme();
  const [w, setW] = useState(0);
  if (!images.length) return null;
  const gap = 4;
  const show = images.slice(0, images.length === 1 ? 1 : images.length === 2 ? 2 : 3);
  const extra = images.length - show.length;
  const cols = show.length;
  const tile = w ? (w - gap * (cols - 1)) / cols : 0;
  const height = cols === 1 ? Math.min(w * (images[0].height / Math.max(images[0].width, 1)), w * 1.1) : tile;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: "row", gap }}>
      {w ? show.map((im, i) => (
        <Pressable key={im.id} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${images.length}`}
          onPress={() => onPress?.(i)} style={{ width: tile, height: cols === 1 ? height : tile, borderRadius: radius.md, overflow: "hidden", backgroundColor: im.placeholder ?? colors.sunk }}>
          <Image source={{ uri: cols === 1 ? im.url : im.thumbUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          {extra > 0 && i === show.length - 1 ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }]}>
              <Text variant="title" style={{ color: "#fff" }}>+{extra}</Text>
            </View>
          ) : null}
        </Pressable>
      )) : null}
    </View>
  );
}

function Count({ icon, count, active, tone, onPress, label }: {
  icon: React.ComponentProps<typeof Icon>["name"]; count?: number; active?: boolean; tone?: string; onPress?: () => void; label: string;
}) {
  const { colors } = useTheme();
  const color = active ? tone ?? colors.primary : colors.ink2;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}${count !== undefined ? `, ${count}` : ""}`} accessibilityState={{ selected: !!active }}
      onPress={onPress} hitSlop={6} style={styles.count}>
      <Icon name={icon} size={22} color={color} fill={active && (icon === "like" || icon === "dislike") ? color : undefined} />
      {count !== undefined ? <Text variant="label" style={{ color, fontSize: 14, fontVariant: ["tabular-nums"] }}>{count}</Text> : null}
    </Pressable>
  );
}

export type PostActions = {
  onLike?: () => void; onDislike?: () => void; onCap?: () => void; onReply?: () => void; onSave?: () => void;
};

export function ActionRow({ post, actions }: { post: Post; actions: PostActions }) {
  const { colors } = useTheme();
  return (
    <View style={styles.actions}>
      <Count icon="like" label="Like" count={post.counts.likes} active={post.me.reaction === "LIKE"} tone={colors.like} onPress={actions.onLike} />
      <Count icon="dislike" label="Dislike" count={post.counts.dislikes} active={post.me.reaction === "DISLIKE"} tone={colors.dislike} onPress={actions.onDislike} />
      <Count icon="cap" label="Cap" count={post.counts.caps} active={post.me.capped} tone={colors.error} onPress={actions.onCap} />
      <View style={{ flex: 1 }} />
      <Count icon="reply" label="Replies" count={post.counts.replies} onPress={actions.onReply} />
      <Count icon="bookmark" label={post.me.saved ? "Saved" : "Save"} active={post.me.saved} tone={colors.like} onPress={actions.onSave} />
    </View>
  );
}

export function PostCard({ post, actions, onPress, onAuthor, onTag, onMood, onPhoto, flat }: {
  post: Post; actions: PostActions; onPress?: () => void; onAuthor?: () => void; onTag?: (s: string) => void; onMood?: (w: string) => void; onPhoto?: (i: number) => void; flat?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.raised, borderColor: colors.line, boxShadow: colors.sh2 }, flat && { borderWidth: 0, backgroundColor: "transparent", padding: 0, boxShadow: undefined }]}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${post.author.handle}'s profile`} onPress={onAuthor} style={styles.who}>
          <Avatar id={post.author.avatarId} size={40} />
          <View style={{ flexShrink: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>{post.author.handle}</Text>
            <Text variant="small" tone="muted">{shortAgoLabel(post.createdAt)}</Text>
          </View>
        </Pressable>
        {post.intent ? <IntentLabel intent={post.intent} /> : null}
      </View>
      <Pressable accessibilityRole={onPress ? "button" : undefined} onPress={onPress} style={{ gap: 12 }}>
        {post.text ? <RichText text={post.text} onTag={onTag} style={flat ? { fontSize: 20, lineHeight: 31 } : undefined} /> : null}
        <MoodChip word={post.mood} onPress={onMood ? () => onMood(post.mood) : undefined} />
      </Pressable>
      <PhotoStrip images={post.images} onPress={onPhoto} />
      <ActionRow post={post} actions={actions} />
      {post.counts.caps >= CAP_NOTE_THRESHOLD ? (
        <View style={{ backgroundColor: colors.errorSoft, borderRadius: radius.sm, padding: 8 }}>
          <Text variant="small" tone="error">{post.counts.caps} readers say this post is not true.</Text>
        </View>
      ) : null}
    </View>
  );
}

export function PostCardSkeleton() {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.raised, borderColor: colors.line, height: 150 }]} />;
}

/** Full-screen swipeable gallery with a position count. */
export function Gallery({ images, start, onClose }: { images: PostImage[]; start: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(start);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <SafeAreaView edges={["top"]} style={styles.galleryBar}>
          <Text variant="label" style={{ color: "#fff" }}>{index + 1} of {images.length}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12}><Icon name="close" color="#fff" /></Pressable>
        </SafeAreaView>
        <FlatList data={images} horizontal pagingEnabled initialScrollIndex={start} keyExtractor={(i) => i.id}
          getItemLayout={(_d, i) => ({ length: width, offset: width * i, index: i })}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <ScrollView style={{ width, height }} contentContainerStyle={{ width, height, justifyContent: "center" }} maximumZoomScale={4} minimumZoomScale={1} centerContent bouncesZoom>
              <Image source={{ uri: item.url }} style={{ width, height: height * 0.8 }} resizeMode="contain" />
            </ScrollView>
          )} />
        <Text variant="small" style={{ color: "#fff", textAlign: "center", position: "absolute", bottom: 32, left: 0, right: 0 }}>Swipe to see more. Pinch to zoom.</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 18, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  who: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  actions: { flexDirection: "row", alignItems: "center", gap: 18, minHeight: 36 },
  count: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  galleryBar: { position: "absolute", zIndex: 2, top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8 },
});

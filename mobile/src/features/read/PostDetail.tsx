import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useOffline } from "../../lib/useOffline";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { api, ApiError, errorText } from "../../api/client";
import { removePost, usePost, usePostActions, useReplies } from "../../api/queries";
import type { Reply } from "../../api/types";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { RULES } from "../../lib/rules";
import { shortAgo } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { IconButton } from "../../ui/button";
import { Banner, EmptyState, Skeleton, useToast } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Field } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { Gallery, PostCard } from "../../ui/post";
import { FormScreen } from "../../ui/screens";
import { ConfirmSheet, MenuSheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function PostDetail({ navigation, route }: NativeStackScreenProps<RootParams, "PostDetail">) {
  const { id } = route.params;
  const { colors } = useTheme();
  const qc = useQueryClient();
  const toast = useToast();
  const me = useAuth((s) => s.user);
  const post = usePost(id);
  const replies = useReplies(id);
  const { react, cap, save } = usePostActions();
  const [menu, setMenu] = useState(false);
  const [confirmPost, setConfirmPost] = useState(false);
  const [confirmReply, setConfirmReply] = useState<Reply | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteOffline, setDeleteOffline] = useState(false);
  const [gallery, setGallery] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const p = post.data ?? route.params.post;
  const advice = p?.intent === "ADVICE";
  const isMine = p?.me.isAuthor;

  async function send() {
    setSending(true); setSendError(null);
    try {
      await api.post(`/posts/${id}/replies`, { text });
      setText("");
      await replies.refetch();
      void qc.invalidateQueries({ queryKey: ["posts"] });
    } catch (e) { setSendError(errorText(e)); } finally { setSending(false); }
  }

  async function runDelete(kind: "post" | "reply") {
    setDeleting(true); setDeleteError(null); setDeleteOffline(false);
    try {
      if (kind === "post") {
        await api.del(`/posts/${id}`);
        removePost(qc, id);
        void qc.invalidateQueries({ queryKey: ["cooldown"] });
        toast.show("Post deleted");
        navigation.goBack();
      } else if (confirmReply) {
        await api.del(`/replies/${confirmReply.id}`);
        setConfirmReply(null);
        await replies.refetch();
        void qc.invalidateQueries({ queryKey: ["posts"] });
        toast.show("Reply deleted");
      }
    } catch (e) {
      if (e instanceof ApiError && e.offline) setDeleteOffline(true);
      else setDeleteError(kind === "post" ? "We couldn't delete your post. Nothing was removed. Please try again." : "We couldn't delete your reply. It's still there. Please try again.");
    } finally { setDeleting(false); }
  }

  async function mark(r: Reply, helpful: boolean) {
    try {
      await (helpful ? api.post(`/replies/${r.id}/helpful`) : api.del(`/replies/${r.id}/helpful`));
      await replies.refetch();
    } catch (e) { toast.show(errorText(e)); }
  }
  async function like(r: Reply) {
    try {
      await (r.me.liked ? api.del(`/replies/${r.id}/like`) : api.post(`/replies/${r.id}/like`));
      await replies.refetch();
    } catch (e) { toast.show(errorText(e)); }
  }

  const offline = useOffline();
  const unavailable = post.isError && post.error instanceof ApiError && post.error.status === 404;
  if (unavailable) {
    return (
      <FormScreen top={<TopBar title="Post" onBack={() => navigation.goBack()} />}>
        <EmptyState title="This post isn't available" body="It may have been removed by its author." action="Back to Read" onAction={() => navigation.goBack()} />
      </FormScreen>
    );
  }

  const menuItems = p ? (isMine
    ? [{ label: "Delete post", danger: true, onPress: () => setConfirmPost(true) }]
    : [
        { label: p.me.saved ? "Remove from saved" : "Save post", onPress: () => save.mutate({ id, saved: !p.me.saved }) },
        { label: "Report post", danger: true, onPress: () => navigation.navigate("Report", { postId: id }) },
      ]) : [];

  return (
    <FormScreen top={<TopBar title="Post" onBack={() => navigation.goBack()} right={p ? <IconButton label="More" onPress={() => setMenu(true)}><Icon name="more" color={colors.ink} /></IconButton> : null} />}
      bottom={p ? (
        <View style={{ gap: 6 }}>
          {sendError ? <Banner tone="error" text={sendError} /> : null}
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Field value={text} onChangeText={setText} placeholder={offline ? "Reconnect to reply" : advice ? "Share what helped you" : "Reply"} editable={!offline} multiline={false} maxLength={RULES.reply.textMax}
                counter={text.length > 0 ? `${text.length} / ${RULES.reply.textMax.toLocaleString()}` : undefined} />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Send reply" disabled={!text.trim() || sending || offline} onPress={send}
              style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: text.trim() ? colors.primary : colors.sunk, marginBottom: text.length > 0 ? 22 : 0 }}>
              <Icon name="send" color={text.trim() ? colors.onPrimary : colors.ink2} />
            </Pressable>
          </View>
        </View>
      ) : null}>
      <ScrollBody>
        {offline && p ? <Banner text="You're offline. Showing what's saved on this device." /> : null}
        {!p ? <><Skeleton height={40} /><Skeleton height={14} /><Skeleton height={14} /></> : (
          <PostCard post={p} flat
            onAuthor={() => navigation.navigate("Author", { handle: p.author.handle })}
            onTag={(slug) => navigation.navigate("Topic", { kind: "hashtag", value: slug })}
            onMood={(w) => navigation.navigate("Topic", { kind: "mood", value: w })}
            onPhoto={(i) => setGallery(i)}
            actions={{
              onLike: () => react.mutate({ id, type: "LIKE" }), onDislike: () => react.mutate({ id, type: "DISLIKE" }),
              onCap: () => cap.mutate(id), onSave: () => save.mutate({ id, saved: !p.me.saved }),
            }} />
        )}
        <Text variant="section">Replies · {replies.data?.items.length ?? p?.counts.replies ?? 0}</Text>
        {replies.isLoading ? <Skeleton height={50} /> : null}
        {replies.isError && !offline ? <Banner tone="error" text="Couldn't load replies." /> : null}
        {replies.data?.items.length === 0 ? <Text tone="muted">No replies yet. Start the conversation.</Text> : null}
        {replies.data?.items.map((r) => (
          <View key={r.id} style={{ flexDirection: "row", gap: 10 }}>
            <Pressable accessibilityRole="button" onPress={() => navigation.navigate("Author", { handle: r.author.handle })}><Avatar id={r.author.avatarId} size={36} /></Pressable>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text variant="bodyStrong" style={{ fontSize: 14 }}>{r.author.handle}</Text>
                {r.me.isAuthor ? (
                  <View style={{ backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}><Text variant="small" tone="primary" style={{ fontWeight: "700", textTransform: "uppercase", fontSize: 10 }}>You</Text></View>
                ) : null}
                <Text variant="small" tone="muted" style={{ flex: 1 }}>{shortAgo(r.createdAt)}</Text>
                {r.me.isAuthor ? (
                  <IconButton label="Delete reply" size={32} onPress={() => { setDeleteError(null); setDeleteOffline(false); setConfirmReply(r); }}><Icon name="trash" size={18} color={colors.ink2} /></IconButton>
                ) : null}
              </View>
              <Text>{r.text}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Like reply, ${r.likes}`} onPress={() => like(r)} style={{ flexDirection: "row", gap: 5, alignItems: "center", minHeight: 32 }}>
                  <Icon name="like" size={18} color={r.me.liked ? colors.like : colors.ink2} fill={r.me.liked ? colors.like : undefined} />
                  {r.likes > 0 ? <Text variant="label" tone={r.me.liked ? "ink" : "muted"}>{r.likes}</Text> : null}
                </Pressable>
                {r.helpful ? <Text variant="label" tone="primary" onPress={r.canMarkHelpful ? () => mark(r, false) : undefined}>Helpful to the author</Text>
                  : r.canMarkHelpful && advice ? <Text variant="label" tone="muted" onPress={() => mark(r, true)}>Mark as helpful</Text> : null}
              </View>
            </View>
          </View>
        ))}
      </ScrollBody>
      <MenuSheet visible={menu} onClose={() => setMenu(false)} items={menuItems} />
      <ConfirmSheet visible={confirmPost} danger title="Delete this post?"
        message="It will disappear for everyone, and its replies and photos go with it. Deleting does not reset your 24-hour wait."
        confirmLabel={deleting ? "Deleting…" : "Delete post"} cancelLabel="Keep post" loading={deleting} error={deleteError} offline={deleteOffline}
        onConfirm={() => runDelete("post")} onCancel={() => { setConfirmPost(false); setDeleteError(null); setDeleteOffline(false); }} />
      <ConfirmSheet visible={confirmReply !== null} danger title="Delete this reply?" message="It will be removed for everyone."
        confirmLabel={deleting ? "Deleting…" : "Delete reply"} cancelLabel="Keep reply" loading={deleting} error={deleteError} offline={deleteOffline}
        onConfirm={() => runDelete("reply")} onCancel={() => { setConfirmReply(null); setDeleteError(null); setDeleteOffline(false); }} />
      {gallery !== null && p ? <Gallery images={p.images} start={gallery} onClose={() => setGallery(null)} /> : null}
      {me ? null : null}
    </FormScreen>
  );
}

import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useOffline } from "../../lib/useOffline";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Image, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { api, ApiError, BASE_URL, getApiToken } from "../../api/client";
import { useMessages } from "../../api/queries";
import { getSocket, onSocket } from "../../api/socket";
import type { MessageItem } from "../../api/types";
import { pickPhotos, uploadPhoto } from "../../api/upload";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { RULES } from "../../lib/rules";
import { clockTime, dayLabel } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { IconButton } from "../../ui/button";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { Icon } from "../../ui/icons";
import { Field } from "../../ui/inputs";
import { Screen, TopBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { SafetySheets } from "../safety/relations";

type Local = MessageItem & { local?: "sending" | "failed"; token?: string; photoUri?: string };

export default function ChatThread({ navigation, route }: NativeStackScreenProps<RootParams, "ChatThread">) {
  const { id, peerId, peerHandle, peerAvatarId } = route.params;
  const { colors } = useTheme();
  const qc = useQueryClient();
  const me = useAuth((s) => s.user)!;
  const q = useMessages(id);
  const [pending, setPending] = useState<Local[]>([]);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const [banner, setBanner] = useState<{ text: string; error?: boolean } | null>(null);
  const server = q.data?.pages.flatMap((p) => p.items) ?? [];
  const items: Local[] = useMemo(() => [...pending, ...server.filter((m) => !pending.some((p) => p.id === m.id))], [pending, server]);

  useEffect(() => {
    const s = getSocket();
    s?.emit("conversation:join", { conversationId: id });
    const off = onSocket("message:new", (p) => { if (p?.conversationId === id) void qc.invalidateQueries({ queryKey: ["messages", id] }); });
    return () => { off(); s?.emit("conversation:leave", { conversationId: id }); };
  }, [id, qc]);

  // Mark the newest message read when the thread is open.
  useEffect(() => {
    const last = server[0];
    if (last && last.authorId !== me.id) {
      api.patch(`/chats/${id}/read`, { lastReadMessageId: last.id }).then(() => qc.invalidateQueries({ queryKey: ["chats"] })).catch(() => undefined);
    }
  }, [server[0]?.id]);

  async function deliver(msg: Local) {
    try {
      let attachmentKey: string | undefined;
      if (msg.photoUri) attachmentKey = (await uploadPhoto(msg.photoUri, "chat", id)).key;
      await api.post(`/chats/${id}/messages`, { body: msg.body, clientToken: msg.token, attachmentKey });
      setPending((cur) => cur.filter((p) => p.id !== msg.id));
      await q.refetch();
      void qc.invalidateQueries({ queryKey: ["chats"] });
    } catch (e) {
      if (e instanceof ApiError && e.code === "BLOCKED") { setBanner({ text: "You can't message this person.", error: true }); setPending((c) => c.filter((p) => p.id !== msg.id)); }
      else setPending((cur) => cur.map((p) => (p.id === msg.id ? { ...p, local: "failed" } : p)));
    }
  }

  function send(body: string, photoUri?: string) {
    const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const msg: Local = { id: `local-${token}`, conversationId: id, authorId: me.id, body, attachmentUrl: null, createdAt: new Date().toISOString(), local: "sending", token, photoUri };
    setPending((cur) => [msg, ...cur]);
    void deliver(msg);
  }

  async function addPhoto() {
    try {
      const [p] = await pickPhotos(1);
      if (p) send("", p.uri);
    } catch { setBanner({ text: "Echo can't open your photos. You can still send text.", error: false }); }
  }

  const offline = useOffline();
  const authHeaders = { Authorization: `Bearer ${getApiToken()}` };

  return (
    <Screen>
      <TopBar onBack={() => navigation.goBack()}
        left={<IconButton label="Back" onPress={() => navigation.goBack()}><Icon name="back" color={colors.ink} /></IconButton>}
        center={(
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 }}>
            {peerAvatarId ? <Avatar id={peerAvatarId} size={32} /> : null}
            <Text variant="bodyStrong" numberOfLines={1} style={{ fontSize: 15 }}>{peerHandle ?? ""}</Text>
          </View>
        )}
        right={<IconButton label="More" onPress={() => setMenu(true)}><Icon name="more" color={colors.ink} /></IconButton>} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {banner ? <View style={{ paddingHorizontal: 16 }}><Banner text={banner.text} tone={banner.error ? "error" : "info"} /></View> : null}
        {q.isLoading ? <View style={{ padding: 16, gap: 12 }}><Skeleton height={36} width="60%" /><Skeleton height={36} width="50%" /></View>
          : q.isError && !items.length ? <EmptyState error title="Couldn't load messages" action="Try again" onAction={() => q.refetch()} />
          : (
            !items.length ? (
              <View style={{ paddingTop: 24 }}><EmptyState title="No messages yet" body={`Say hello to ${peerHandle ?? "them"}.`} /></View>
            ) : (
            <FlatList inverted data={items} keyExtractor={(m) => m.id} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 6 }}
              ListFooterComponent={offline ? <View style={{ paddingVertical: 8 }}><Banner text="You're offline. Showing messages saved on this device." /></View> : undefined}
              onEndReached={() => q.hasNextPage && q.fetchNextPage()}
              renderItem={({ item, index }) => {
                const mine = item.authorId === me.id;
                const uri = item.photoUri ?? (item.attachmentUrl ? `${BASE_URL}${item.attachmentUrl}` : null);
                // The list is newest first: index - 1 is the next message, index + 1 the previous one.
                const next = items[index - 1];
                const prev = items[index + 1];
                const day = (m: Local) => new Date(m.createdAt).toDateString();
                const newDay = !prev || day(prev) !== day(item);
                const endOfRun = !next || next.authorId !== item.authorId || day(next) !== day(item)
                  || new Date(next.createdAt).getTime() - new Date(item.createdAt).getTime() > 5 * 60_000;
                const showMeta = item.local === "failed" || endOfRun;
                return (
                  <View style={{ gap: 6 }}>
                    {newDay ? <Text variant="small" tone="muted" style={{ alignSelf: "center", paddingTop: 8, paddingBottom: 4 }}>{dayLabel(item.createdAt)}</Text> : null}
                    <View style={{ maxWidth: "78%", alignSelf: mine ? "flex-end" : "flex-start", borderRadius: 18, padding: uri && !item.body ? 4 : undefined,
                      paddingVertical: uri && !item.body ? undefined : 10, paddingHorizontal: uri && !item.body ? undefined : 14,
                      borderBottomRightRadius: mine ? 6 : 18, borderBottomLeftRadius: mine ? 18 : 6,
                      backgroundColor: mine ? colors.primary : colors.raised, borderWidth: mine ? 0 : 1, borderColor: colors.line,
                      opacity: item.local === "sending" ? 0.6 : 1, outlineWidth: item.local === "failed" ? 2 : 0, outlineColor: colors.error, outlineOffset: 1 }}>
                      {uri ? (
                        <Pressable accessibilityRole="imagebutton" accessibilityLabel="Open photo" onPress={() => navigation.navigate("PhotoViewer", { url: uri, title: `${mine ? "You" : peerHandle} · ${clockTime(new Date(item.createdAt))}` })}>
                          <Image source={{ uri, headers: item.photoUri ? undefined : authHeaders }} style={{ width: 200, height: 200, borderRadius: 14 }} resizeMode="cover" />
                        </Pressable>
                      ) : null}
                      {item.body ? <Text style={{ fontSize: 15, lineHeight: 20, color: mine ? colors.onPrimary : colors.ink }}>{item.body}</Text> : null}
                    </View>
                    {showMeta ? (
                      <Text variant="small" tone={item.local === "failed" ? "error" : "muted"} style={{ fontSize: 11, alignSelf: mine ? "flex-end" : "flex-start", marginHorizontal: 4, marginBottom: 6 }}
                        onPress={item.local === "failed" ? () => { setPending((c) => c.map((p) => (p.id === item.id ? { ...p, local: "sending" } : p))); void deliver(item); } : undefined}>
                        {item.local === "failed" ? "Not sent. Tap to try again." : clockTime(new Date(item.createdAt))}
                      </Text>
                    ) : null}
                  </View>
                );
              }} />
            )
          )}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
          <IconButton label="Add photo" disabled={offline} onPress={addPhoto}><Icon name="image" color={colors.ink} /></IconButton>
          <View style={{ flex: 1 }}><Field value={text} onChangeText={setText} placeholder={offline ? "Reconnect to send messages" : "Message"} editable={!offline} maxLength={RULES.message.max} multiline={false} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!text.trim() || offline} onPress={() => { send(text.trim()); setText(""); }}
            style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: text.trim() ? colors.primary : colors.sunk }}>
            <Icon name="send" color={text.trim() ? colors.onPrimary : colors.ink2} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <SafetySheets person={{ id: peerId ?? server.find((m) => m.authorId !== me.id)?.authorId ?? "", handle: peerHandle ?? "this person" }} open={menu} onClose={() => setMenu(false)}
        onDone={() => navigation.goBack()}
        extraItems={[{ label: "View profile", onPress: () => peerHandle && navigation.navigate("Author", { handle: peerHandle }) }]} />
    </Screen>
  );
}

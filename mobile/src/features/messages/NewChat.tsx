import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { api, ApiError, errorText } from "../../api/client";
import type { PersonHit } from "../../api/types";
import type { RootParams } from "../../app/types";
import { joinedMonth } from "../../lib/time";
import { Avatar } from "../../ui/avatar";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { SearchField } from "../../ui/inputs";
import { Screen, TopBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function NewChat({ navigation }: NativeStackScreenProps<RootParams, "NewChat">) {
  const { colors } = useTheme();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setQ(input.trim()), 300); return () => clearTimeout(t); }, [input]);
  const search = useQuery({ queryKey: ["people", q], enabled: q.length > 0, queryFn: () => api.get<PersonHit[]>("/users/search", { q }) });
  const offline = search.error instanceof ApiError && search.error.offline;

  async function open(p: PersonHit) {
    setOpening(p.id); setError(null);
    try {
      const c = await api.post<{ id: string; peer: { id: string; handle: string; avatarId: string } }>("/chats/start", { peerUserId: p.id });
      navigation.replace("ChatThread", { id: c.id, peerId: c.peer.id, peerHandle: c.peer.handle, peerAvatarId: c.peer.avatarId });
    } catch (e) { setError(e instanceof ApiError && !e.offline ? errorText(e) : "Couldn't open the chat. Try again."); setOpening(null); }
  }

  return (
    <Screen>
      <TopBar title="New message" onBack={() => navigation.goBack()} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><SearchField value={input} onChangeText={setInput} placeholder="Search by handle" autoFocus /></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, flexGrow: 1 }}>
        {offline ? <Banner text="You're offline. Connect to the internet to find someone." /> : null}
        {error ? <Banner tone="error" text={error} style={{ marginBottom: 8 }} /> : null}
        {!q ? <EmptyState title="Who do you want to message?" body="Type a handle to find someone." />
          : search.isLoading ? <><Skeleton height={44} style={{ marginVertical: 10 }} /><Skeleton height={44} /></>
          : search.data && !search.data.length ? <EmptyState title={`No one called "${q}"`} body="Check the handle and try again." />
          : search.data?.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" disabled={opening !== null} onPress={() => open(p)}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: opening && opening !== p.id ? 0.5 : 1 }}>
              <Avatar id={p.avatarId} size={44} />
              <View><Text variant="bodyStrong">{p.handle}</Text><Text tone="muted">{opening === p.id ? "Opening the chat…" : `Joined ${joinedMonth(p.joinedAt)}`}</Text></View>
            </Pressable>
          ))}
      </ScrollView>
    </Screen>
  );
}

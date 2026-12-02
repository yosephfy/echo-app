import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { View } from "react-native";
import { ApiError } from "../../api/client";
import { useRelations } from "../../api/queries";
import type { RelationItem } from "../../api/types";
import type { RootParams } from "../../app/types";
import { Avatar } from "../../ui/avatar";
import { Button } from "../../ui/button";
import { Banner, EmptyState, Skeleton } from "../../ui/feedback";
import { Screen, TopBar } from "../../ui/layout";
import { ConfirmSheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { useRelationMutations } from "../safety/relations";

export default function Blocked({ navigation }: NativeStackScreenProps<RootParams, "Blocked">) {
  const { colors } = useTheme();
  const q = useRelations();
  const { clear } = useRelationMutations();
  const [confirm, setConfirm] = useState<RelationItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const items = q.data?.items ?? [];

  async function undo(r: RelationItem) {
    setError(null);
    try { await clear.mutateAsync({ user: r.user, kind: r.kind }); setConfirm(null); }
    catch (e) { setError(e instanceof ApiError && e.offline ? "You're offline. Connect to the internet to change this list." : `We couldn't unblock ${r.user.handle}. They are still blocked. Please try again.`); }
  }

  return (
    <Screen>
      <TopBar title="Muted and blocked" onBack={() => navigation.goBack()} />
      <View style={{ padding: 16, gap: 8 }}>
        {q.isLoading ? <><Skeleton height={44} /><Skeleton height={44} /></>
          : q.isError ? <EmptyState error title="Couldn't load your list" body="Check your connection and try again." action="Try again" onAction={() => q.refetch()} />
          : items.length === 0 ? <EmptyState title="No one muted or blocked" body="People you mute or block are listed here, and you can undo it any time." />
          : items.map((r) => (
            <View key={r.user.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <Avatar id={r.user.avatarId} size={44} />
              <View style={{ flex: 1 }}><Text variant="bodyStrong">{r.user.handle}</Text><Text variant="caption">{r.kind === "BLOCK" ? "Blocked" : "Muted"}</Text></View>
              <Button label={r.kind === "BLOCK" ? "Unblock" : "Unmute"} size="sm" onPress={() => (r.kind === "BLOCK" ? (setError(null), setConfirm(r)) : void undo(r))} />
            </View>
          ))}
        {error && !confirm ? <Banner tone="error" text={error} /> : null}
      </View>
      <ConfirmSheet visible={confirm !== null} title={`Unblock ${confirm?.user.handle}?`} message="You will see each other's posts again and can message each other. Your earlier chat comes back. They are not told."
        confirmLabel={clear.isPending ? "Unblocking…" : "Unblock"} cancelLabel="Keep blocked" loading={clear.isPending} error={error}
        onConfirm={() => confirm && void undo(confirm)} onCancel={() => { setConfirm(null); setError(null); }} />
    </Screen>
  );
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { api, errorText, ApiError } from "../../api/client";
import { useToast } from "../../ui/feedback";
import { ConfirmSheet, MenuSheet } from "../../ui/sheet";

type Person = { id: string; handle: string };
export type Kind = "MUTE" | "BLOCK";

export function useRelationMutations() {
  const qc = useQueryClient();
  const toast = useToast();
  const set = useMutation({
    mutationFn: ({ user, kind }: { user: Person; kind: Kind }) => api.post("/relations", { userId: user.id, kind }),
    onSuccess: (_r, { user, kind }) => {
      toast.show(kind === "MUTE" ? `${user.handle} muted` : `${user.handle} blocked`);
      void qc.invalidateQueries();
    },
  });
  const clear = useMutation({
    mutationFn: ({ user }: { user: Person; kind: Kind }) => api.del(`/relations/${user.id}`),
    onSuccess: (_r, { user, kind }) => {
      toast.show(kind === "MUTE" ? `${user.handle} unmuted` : `${user.handle} unblocked`);
      void qc.invalidateQueries();
    },
  });
  return { set, clear };
}

/** The Mute and Block menu and their confirm sheets (Safety.Block). */
export function SafetySheets({ person, open, onClose, onDone, extraItems = [] }: {
  person: Person; open: boolean; onClose: () => void; onDone?: (kind: Kind) => void;
  extraItems?: { label: string; onPress: () => void }[];
}) {
  const { set } = useRelationMutations();
  const [confirm, setConfirm] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  async function run() {
    if (!confirm) return;
    setError(null); setOffline(false);
    try {
      await set.mutateAsync({ user: person, kind: confirm });
      const kind = confirm;
      setConfirm(null);
      onDone?.(kind);
    } catch (e) {
      if (e instanceof ApiError && e.offline) setOffline(true);
      else setError(confirm === "BLOCK" ? `We couldn't block ${person.handle}. Nothing changed. Please try again.` : errorText(e));
    }
  }

  return (
    <>
      <MenuSheet visible={open} onClose={onClose} items={[
        ...extraItems,
        { label: `Mute ${person.handle}`, onPress: () => setConfirm("MUTE") },
        { label: `Block ${person.handle}`, onPress: () => setConfirm("BLOCK"), danger: true },
      ]} />
      <ConfirmSheet visible={confirm !== null} danger={confirm === "BLOCK"}
        title={confirm === "BLOCK" ? `Block ${person.handle}?` : `Mute ${person.handle}?`}
        message={confirm === "BLOCK"
          ? "Their posts and replies are hidden from you, and yours from them. Neither of you can message the other, and the chat leaves your list. They are not told."
          : "Their posts and replies stop showing for you. They can still message you, and they are not told."}
        confirmLabel={confirm === "BLOCK" ? (set.isPending ? "Blocking…" : "Block") : set.isPending ? "Muting…" : "Mute"}
        loading={set.isPending} error={error} offline={offline}
        onConfirm={run} onCancel={() => { setConfirm(null); setError(null); setOffline(false); }} />
    </>
  );
}

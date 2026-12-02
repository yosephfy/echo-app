import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api, ApiError, errorText } from "../../api/client";
import { useCooldown, useMyPosts } from "../../api/queries";
import { pickPhotos, uploadPhoto } from "../../api/upload";
import type { Intent, Post } from "../../api/types";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { clockTime } from "../../lib/time";
import { remindersEnabled, scheduleNextPostReminder, setRemindersEnabled } from "../../lib/reminders";
import { isValidMood, normalizeMood, RULES } from "../../lib/rules";
import { Button, IconButton } from "../../ui/button";
import { Banner, Skeleton, useToast } from "../../ui/feedback";
import { Icon, Ripple } from "../../ui/icons";
import { Choice, Field } from "../../ui/inputs";
import { ScrollBody, TopBar } from "../../ui/layout";
import { INTENT_LABEL, PostCard } from "../../ui/post";
import { FormScreen } from "../../ui/screens";
import { ConfirmSheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { radius } from "../../ui/tokens";
import { clearDraft, Draft, emptyDraft, loadDraft, saveDraft } from "./draft";

type Photo = { id: string; uri: string; status: "uploading" | "done" | "failed"; key?: string };
const INTENTS: Intent[] = ["JUST_SHARING", "ADVICE", "VENT"];

export default function Composer({ navigation }: NativeStackScreenProps<RootParams, "Composer">) {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const toast = useToast();
  const user = useAuth((s) => s.user)!;
  const cooldown = useCooldown();
  const mine = useMyPosts();
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [mood, setMood] = useState("");
  const [moodTouched, setMoodTouched] = useState(false);
  const [pasted, setPasted] = useState(false);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [remind, setRemind] = useState(true);
  const started = useRef(false);

  const startUpload = (p: Photo) => {
    setPhotos((cur) => cur.map((x) => (x.id === p.id ? { ...x, status: "uploading" } : x)));
    uploadPhoto(p.uri, "post")
      .then((r) => setPhotos((cur) => cur.map((x) => (x.id === p.id ? { ...x, status: "done", key: r.key } : x))))
      .catch(() => setPhotos((cur) => cur.map((x) => (x.id === p.id ? { ...x, status: "failed" } : x))));
  };

  // Restore the draft once, and upload its photos again because grants expire.
  useEffect(() => {
    loadDraft(user.id).then((d) => {
      setText(d.text); setMood(d.mood); setIntent(d.intent);
      const restored = d.photos.map<Photo>((p) => ({ ...p, status: "uploading" }));
      setPhotos(restored);
      restored.forEach(startUpload);
      setLoaded(true); started.current = true;
    });
    remindersEnabled().then(setRemind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!started.current) return;
    const d: Draft = { text, mood, intent, photos: photos.map(({ id, uri }) => ({ id, uri })) };
    void saveDraft(user.id, d);
  }, [text, mood, intent, photos, user.id]);

  const moodWord = normalizeMood(mood);
  const moodOk = isValidMood(moodWord);
  const moodError = pasted ? "Use one word with no spaces." : moodTouched && !moodOk ? `Use one word of ${RULES.mood.min} to ${RULES.mood.max} letters.` : null;
  const uploading = photos.some((p) => p.status === "uploading");
  const failed = photos.some((p) => p.status === "failed");
  const hasContent = text.trim().length > 0 || photos.length > 0;
  const canPublish = moodOk && hasContent && !uploading && !failed;

  async function addPhotos() {
    setPhotoError(null);
    try {
      const picked = await pickPhotos(RULES.post.photosMax - photos.length);
      const fresh = picked.map<Photo>((p, i) => ({ id: `${Date.now()}-${i}`, uri: p.uri, status: "uploading" }));
      setPhotos((cur) => [...cur, ...fresh].slice(0, RULES.post.photosMax));
      fresh.forEach(startUpload);
    } catch (e) {
      setPhotoError(e instanceof ApiError && e.code === "PHOTO_DENIED"
        ? "Echo can't open your photos. You can still post text, or allow access in Settings." : errorText(e));
    }
  }

  const move = (id: string, delta: number) => setPhotos((cur) => {
    const i = cur.findIndex((p) => p.id === id); const j = i + delta;
    if (i < 0 || j < 0 || j >= cur.length) return cur;
    const next = [...cur]; [next[i], next[j]] = [next[j], next[i]]; return next;
  });

  async function publish() {
    setPublishing(true); setError(null);
    try {
      const created = await api.post<Post>("/posts", {
        text: text.trim(), mood: moodWord, intent,
        photoKeys: photos.map((p) => p.key!).filter(Boolean),
      });
      await clearDraft(user.id);
      started.current = false;
      void qc.invalidateQueries({ queryKey: ["posts"] });
      void qc.invalidateQueries({ queryKey: ["cooldown"] });
      void scheduleNextPostReminder(new Date(new Date(created.createdAt).getTime() + RULES.cooldownHours * 3_600_000));
      setConfirm(false);
      toast.show("Your post is live");
      navigation.goBack();
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, "Couldn't publish. What you wrote is still here.");
      setError(err);
      if (err.code === "COOLDOWN") { setConfirm(false); void cooldown.refetch(); }
    } finally { setPublishing(false); }
  }

  if (!loaded || cooldown.isLoading) {
    return <FormScreen top={<TopBar title="Write" onBack={() => navigation.goBack()} />}><ScrollBody><Skeleton height={20} /><Skeleton height={20} /></ScrollBody></FormScreen>;
  }

  // The wait is running: Write stays reachable and says exactly when it opens.
  if (cooldown.data && !cooldown.data.canPost) {
    const opens = new Date(cooldown.data.nextPostAt!);
    const last = mine.data?.pages[0]?.items[0];
    return (
      <FormScreen top={<TopBar title="Write" onBack={() => navigation.goBack()} />}
        bottom={(
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button label="Read posts" variant="primary" onPress={() => navigation.goBack()} />
            <Button label={remind ? "Reminder on" : "Remind me"} onPress={async () => {
              const on = !remind; setRemind(on); await setRemindersEnabled(on);
              if (on) await scheduleNextPostReminder(opens);
            }} />
          </View>
        )}>
        <ScrollBody>
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center", backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: 16 }}>
            <Ripple size={40} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text variant="label">Your next post opens at {clockTime(opens)}</Text>
              <Text variant="caption">One reminder when it opens, if you turn it on.</Text>
            </View>
          </View>
          {last ? <PostCard post={last} actions={{}} /> : null}
        </ScrollBody>
      </FormScreen>
    );
  }

  const preview: Post = {
    id: "preview", text: text.trim(), mood: moodWord, intent, hashtags: [], author: { id: user.id, handle: user.handle, avatarId: user.avatarId },
    createdAt: new Date().toISOString(), counts: { likes: 0, dislikes: 0, caps: 0, replies: 0, saves: 0 },
    me: { reaction: null, capped: false, saved: false, isAuthor: true },
    images: photos.map((p, i) => ({ id: p.id, position: i + 1, width: 4, height: 3, placeholder: null, url: p.uri, thumbUrl: p.uri })),
  };

  return (
    <FormScreen top={<TopBar title="Write" onBack={() => navigation.goBack()} />}
      bottom={<Button label="Publish" variant="primary" block disabled={!canPublish} onPress={() => { setError(null); setConfirm(true); }} />}>
      <ScrollBody gap={18}>
        {error?.offline ? <Banner text="You're offline. Connect to the internet to publish. Your post is saved on this device." /> : null}
        {error && !error.offline && error.code !== "COOLDOWN" ? <Banner tone="error" text={error.code ? error.message : "Couldn't publish. What you wrote is still here."} /> : null}
        <Field value={text} onChangeText={setText} multiline placeholder="What's on your mind?" maxLength={RULES.post.textMax}
          counter={text.length > RULES.post.textMax - 200 ? `${text.length} / ${RULES.post.textMax}` : undefined} />
        <View>
          <View style={styles.split}><Text variant="label">Mood</Text><Text variant="small" tone="muted">Required</Text></View>
          <Field value={mood} placeholder="One word, like restless" autoCapitalize="none" autoCorrect={false} maxLength={RULES.mood.max + 5}
            onChangeText={(t) => { setPasted(/\s/.test(t.trim())); setMood(t.replace(/\s/g, "")); }} onBlur={() => setMoodTouched(true)}
            error={moodError} valid={moodOk && !pasted} hint={moodError ? undefined : "How does this post feel? Letters only."} />
        </View>
        <View style={{ gap: 8 }}>
          <View style={styles.split}><Text variant="label">Why I'm posting</Text><Text variant="small" tone="muted">Optional</Text></View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {INTENTS.map((i) => <Choice key={i} label={INTENT_LABEL[i]} on={intent === i} onPress={() => setIntent(intent === i ? null : i)} />)}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <View style={styles.split}><Text variant="label">Photos</Text><Text variant="small" tone="muted">{photos.length} / {RULES.post.photosMax}</Text></View>
          {photoError ? <Banner text={photoError} /> : null}
          {failed ? <Banner tone="error" text="A photo didn't upload. Tap it to try again or remove it." /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }} style={{ marginHorizontal: -4 }}>
            {photos.map((p, i) => (
              <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Photo ${i + 1}`} onPress={() => (p.status === "failed" ? startUpload(p) : setSelected(selected === p.id ? null : p.id))}
                style={{ width: 96, height: 96, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.sunk, borderWidth: selected === p.id ? 2 : 0, borderColor: colors.primary }}>
                <Image source={{ uri: p.uri }} style={[StyleSheet.absoluteFill, p.status !== "done" && { opacity: 0.5 }]} />
                <View style={{ position: "absolute", left: 6, top: 6, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" }}>
                  <Text variant="small" style={{ color: "#fff", fontWeight: "700" }}>{i + 1}</Text>
                </View>
                {p.status === "uploading" ? <Text variant="small" style={{ position: "absolute", bottom: 6, left: 6, color: "#fff" }}>Uploading…</Text> : null}
                {p.status === "failed" ? <Text variant="small" style={{ position: "absolute", bottom: 6, left: 6, color: "#fff" }}>Tap to retry</Text> : null}
              </Pressable>
            ))}
            {photos.length < RULES.post.photosMax ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Add photos" onPress={addPhotos}
                style={{ width: 96, height: 96, borderRadius: radius.md, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.lineStrong, alignItems: "center", justifyContent: "center", gap: 4 }}>
                <Icon name="photo" color={colors.ink2} /><Text variant="small" tone="muted">Add photos</Text>
              </Pressable>
            ) : null}
          </ScrollView>
          {selected ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button label="Move earlier" size="sm" onPress={() => move(selected, -1)} />
              <Button label="Move later" size="sm" onPress={() => move(selected, 1)} />
              <Button label="Remove" size="sm" variant="danger" onPress={() => { setPhotos((c) => c.filter((p) => p.id !== selected)); setSelected(null); }} />
            </View>
          ) : null}
          <Text variant="small" tone="muted">The number on each photo is the order readers see.</Text>
        </View>
      </ScrollBody>
      <ConfirmSheet visible={confirm} title="Publish this post?" confirmLabel={publishing ? "Publishing…" : "Publish now"} cancelLabel="Keep editing"
        message="Publishing starts your 24-hour cooldown. Your post goes live right away." loading={publishing}
        error={error && !error.offline && error.code !== "COOLDOWN" ? (error.code ? error.message : "Couldn't publish. What you wrote is still here.") : null} offline={!!error?.offline}
        onConfirm={publish} onCancel={() => setConfirm(false)}>
        <PostCard post={preview} actions={{}} />
      </ConfirmSheet>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ split: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 } });

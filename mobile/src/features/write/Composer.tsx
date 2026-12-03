import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useOffline } from "../../lib/useOffline";
import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { api, ApiError, errorText } from "../../api/client";
import { useCooldown, useMyPosts } from "../../api/queries";
import { pickPhotos, uploadPhoto } from "../../api/upload";
import type { Intent, Post } from "../../api/types";
import type { RootParams } from "../../app/types";
import { useAuth } from "../../lib/auth";
import { clockTime } from "../../lib/time";
import { remindersEnabled, scheduleNextPostReminder, setRemindersEnabled } from "../../lib/reminders";
import { isValidMood, normalizeMood, RULES } from "../../lib/rules";
import { Button } from "../../ui/button";
import { Banner, Skeleton, useToast } from "../../ui/feedback";
import { Ripple } from "../../ui/icons";
import { Field, IntentChoice } from "../../ui/inputs";
import { ScrollBody, TitleBar } from "../../ui/layout";
import { INTENT_LABEL, PostCard } from "../../ui/post";
import { FormScreen } from "../../ui/screens";
import { ConfirmSheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { font, radius } from "../../ui/tokens";
import { clearDraft, Draft, loadDraft, saveDraft } from "./draft";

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
  const offline = useOffline() || !!error?.offline;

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
    return <FormScreen top={<TitleBar title="Write" right={<Button label="Close" variant="ghost" size="sm" onPress={() => navigation.goBack()} />} />}><ScrollBody><Skeleton height={20} /><Skeleton height={20} /></ScrollBody></FormScreen>;
  }

  // The wait is running: Write stays reachable and says exactly when it opens.
  if (cooldown.data && !cooldown.data.canPost) {
    const opens = new Date(cooldown.data.nextPostAt!);
    const last = mine.data?.pages[0]?.items[0];
    return (
      <FormScreen top={<TitleBar title="Write" right={<Button label="Close" variant="ghost" size="sm" onPress={() => navigation.goBack()} />} />}
        bottom={(
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button label="Read posts" onPress={() => navigation.goBack()} />
            <Button label={remind ? "Reminder on" : "Remind me"} variant={remind ? "secondary" : "primary"} onPress={async () => {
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
          {last ? <View style={{ gap: 8 }}><Text variant="caption">Your last post</Text><PostCard post={last} actions={{}} /></View> : null}
        </ScrollBody>
      </FormScreen>
    );
  }

  const nFailed = photos.filter((p) => p.status === "failed").length;
  const preview: Post = {
    id: "preview", text: text.trim(), mood: moodWord, intent, hashtags: [], author: { id: user.id, handle: user.handle, avatarId: user.avatarId },
    createdAt: new Date().toISOString(), counts: { likes: 0, dislikes: 0, caps: 0, replies: 0, saves: 0 },
    me: { reaction: null, capped: false, saved: false, isAuthor: true },
    images: photos.map((p, i) => ({ id: p.id, position: i + 1, width: 4, height: 3, placeholder: null, url: p.uri, thumbUrl: p.uri })),
  };

  return (
    <FormScreen top={<TitleBar title="Write" right={<Button label="Close" variant="ghost" size="sm" onPress={() => navigation.goBack()} />} />}
      bottom={<View style={{ gap: 10 }}>{offline ? <Text variant="small" tone="muted" style={{ textAlign: "center" }}>Reconnect to add photos and publish.</Text> : null}<Button label="Publish" variant="primary" block disabled={!canPublish || offline} onPress={() => { setError(null); setConfirm(true); }} /></View>}>
      <ScrollBody gap={18}>
        {offline ? <Banner text="You're offline. Your draft is saved on this device." /> : null}
        {error && !error.offline && error.code !== "COOLDOWN" ? <Banner tone="error" text={error.code ? error.message : "Couldn't publish. What you wrote is still here."} /> : null}
        <View>
          <TextInput value={text} onChangeText={setText} multiline placeholder="What do you want to put down today?" maxLength={RULES.post.textMax}
            accessibilityLabel="Your post" testID="composer-text" placeholderTextColor={colors.ink2} scrollEnabled={false}
            style={{ minHeight: 110, fontFamily: font.serif, fontSize: 19, lineHeight: 29, color: colors.ink, textAlignVertical: "top", padding: 0 }} />
          {text.length > RULES.post.textMax - 200 ? <Text variant="small" tone="muted" style={{ alignSelf: "flex-end" }}>{text.length} / {RULES.post.textMax}</Text> : null}
        </View>
        <View>
          <View style={styles.split}><Text variant="label">Mood</Text><Text variant="small" tone="muted">Required</Text></View>
          <Field value={mood} placeholder="One word, like restless" autoCapitalize="none" autoCorrect={false} maxLength={RULES.mood.max + 5}
            onChangeText={(t) => { setPasted(/\s/.test(t.trim())); setMood(t.replace(/\s/g, "")); }} onBlur={() => setMoodTouched(true)}
            error={moodError} valid={moodOk && !pasted} hint={moodError ? undefined : "One word, no spaces. Letters only."}
            counter={mood.length ? `${mood.length} / ${RULES.mood.max}` : `${RULES.mood.min} to ${RULES.mood.max}`} />
        </View>
        <View style={{ gap: 8 }}>
          <View style={styles.split}><Text variant="label">Why I'm posting</Text><Text variant="small" tone="muted">Optional</Text></View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {INTENTS.map((i) => <IntentChoice key={i} label={INTENT_LABEL[i]} on={intent === i} onPress={() => setIntent(intent === i ? null : i)} />)}
          </View>
          <Text variant="caption">{intent ? `Readers will see "${INTENT_LABEL[intent]}" on your post. Tap it again to clear.` : "Pick one if you want readers to know."}</Text>
        </View>
        {photos.length ? (
          <View style={{ gap: 8 }}>
            <View style={styles.split}><Text variant="label">Photos</Text><Text variant="small" tone="muted">{photos.length} of {RULES.post.photosMax}</Text></View>
            {failed ? <Banner tone="error" text={nFailed === 1 ? "1 photo didn't upload. Retry it or remove it to publish." : `${nFailed} photos didn't upload. Retry them or remove them to publish.`} /> : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 16 }}>
              {photos.map((p, i) => (
                <View key={p.id} style={{ gap: 4, alignItems: "flex-start" }}>
                  <View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Photo ${i + 1}`} onPress={() => (p.status === "failed" ? startUpload(p) : setSelected(selected === p.id ? null : p.id))}
                    style={{ width: 88, height: 88, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.sunk, borderWidth: selected === p.id ? 2 : 0, borderColor: colors.primary }}>
                    <Image source={{ uri: p.uri }} style={[StyleSheet.absoluteFill, p.status !== "done" && { opacity: 0.5 }]} />
                    <View style={{ position: "absolute", left: 6, top: 6, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" }}>
                      <Text variant="small" style={{ color: "#fff", fontWeight: "700" }}>{i + 1}</Text>
                    </View>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} hitSlop={8}
                    onPress={() => { setPhotos((c) => c.filter((x) => x.id !== p.id)); if (selected === p.id) setSelected(null); }}
                    style={{ position: "absolute", right: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" }}>
                    <Text variant="small" style={{ color: "#fff", fontWeight: "700", lineHeight: 16 }}>×</Text>
                  </Pressable>
                  </View>
                  <Text variant="caption" tone={p.status === "failed" ? "error" : "muted"}>{p.status === "uploading" ? "Uploading…" : p.status === "failed" ? "Failed, tap to retry" : "Uploaded"}</Text>
                </View>
              ))}
            </ScrollView>
            {selected ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label="Move earlier" size="sm" onPress={() => move(selected, -1)} />
                <Button label="Move later" size="sm" onPress={() => move(selected, 1)} />
                <Button label="Remove" size="sm" variant="danger" onPress={() => { setPhotos((c) => c.filter((p) => p.id !== selected)); setSelected(null); }} />
              </View>
            ) : null}
          </View>
        ) : null}
        {photoError ? <Banner text={photoError} /> : null}
        {photos.length < RULES.post.photosMax ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Add photos" accessibilityState={{ disabled: offline }} disabled={offline} onPress={addPhotos}
            style={({ pressed }) => ({ minHeight: 48, borderRadius: radius.md, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.lineStrong, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: offline ? 0.5 : pressed ? 0.7 : 1 })}>
            <Text variant="bodyStrong" style={{ fontSize: 15, color: offline ? colors.ink2 : colors.primaryInk }}>+ Add photos</Text>
            {photos.length ? null : <Text variant="caption">up to {RULES.post.photosMax}</Text>}
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }} />
        {!text.trim() && !mood ? <Text variant="caption">Add your text and a mood to publish. One post every 24 hours, live right away. Type #hashtags inside your text.</Text> : null}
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

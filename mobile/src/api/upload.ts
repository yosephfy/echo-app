import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { api, ApiError } from "./client";

export type PickedPhoto = { uri: string; width: number; height: number };

/** Opens the photo library. Returns [] when the person cancels, throws when access is denied. */
export async function pickPhotos(max: number): Promise<PickedPhoto[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new ApiError(0, "Echo can't open your photos.", { code: "PHOTO_DENIED" });
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: Math.max(1, max), quality: 1,
  });
  if (res.canceled) return [];
  return res.assets.map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
}

async function prepare(uri: string) {
  const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 2000 } }], {
    compress: 0.85, format: ImageManipulator.SaveFormat.JPEG,
  });
  const blob = await (await fetch(out.uri)).blob();
  return { blob, uri: out.uri };
}

/** The upload adapter: grant, upload straight to the bucket, then let the server finish. */
export async function uploadPhoto(uri: string, kind: "post" | "chat", conversationId?: string) {
  const { blob } = await prepare(uri);
  const intent = await api.post<{ key: string; uploadUrl: string; headers: Record<string, string> }>("/storage/upload-intent", {
    kind, contentType: "image/jpeg", sizeBytes: blob.size, conversationId,
  });
  let put: Response;
  try {
    put = await fetch(intent.uploadUrl, { method: "PUT", headers: intent.headers, body: blob });
  } catch {
    throw new ApiError(0, "You're offline. Connect to the internet and try again.", { code: "OFFLINE" });
  }
  if (!put.ok) throw new ApiError(put.status, "The photo didn't upload. Try again.");
  const done = await api.post<{ key: string; mediaUrl?: string; width?: number; height?: number; placeholder?: string | null; thumbUrl?: string; url?: string }>("/storage/complete", { key: intent.key });
  return done;
}

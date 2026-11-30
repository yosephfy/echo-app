import * as ImageManipulator from "expo-image-manipulator";
import { api, BASE_URL } from "../api/client";

export enum StorageKind {
  AVATAR = "AVATAR",
  CHAT_IMAGE = "CHAT_IMAGE",
}

type UploadOptions = {
  kind: StorageKind;
  ids?: { conversationId?: string };
  transform?: { quality?: number; maxWidth?: number; maxHeight?: number };
};

type UploadIntent = {
  key: string;
  uploadUrl: string;
  headers: { "Content-Type": string };
};

/** Files are addressed by stable object keys; the backend owns access checks. */
export function mediaUrlForKey(key: string): string {
  if (/^https?:\/\//i.test(key)) return key;
  const parts = key.split("/");
  if (parts[0] !== "users" || !parts[1]) return key;
  if (parts[2] === "avatar" && parts.length === 4) {
    return `${BASE_URL}/storage/avatar/${parts[1]}/${parts[3]}`;
  }
  if (parts[2] === "chat" && parts[3] && parts.length === 5) {
    return `${BASE_URL}/storage/chat/${parts[1]}/${parts[3]}/${parts[4]}`;
  }
  return key;
}

export async function uploadFile(
  source: { localUri: string },
  options: UploadOptions,
): Promise<{ url: string; path: string }> {
  if (options.kind === StorageKind.CHAT_IMAGE && !options.ids?.conversationId) {
    throw new Error("A conversation is required for chat images");
  }

  const actions: ImageManipulator.Action[] = [];
  if (options.transform?.maxWidth || options.transform?.maxHeight) {
    actions.push({
      resize: {
        width: options.transform.maxWidth,
        height: options.transform.maxHeight,
      },
    });
  }
  const image = await ImageManipulator.manipulateAsync(source.localUri, actions, {
    format: ImageManipulator.SaveFormat.JPEG,
    compress: options.transform?.quality ?? 0.8,
  });
  const blob = await (await fetch(image.uri)).blob();
  const contentType = "image/jpeg";
  const intent = await api.post<UploadIntent>("/storage/upload-intent", {
    kind: options.kind === StorageKind.AVATAR ? "avatar" : "chat",
    contentType,
    sizeBytes: blob.size,
    conversationId: options.ids?.conversationId,
  });
  const uploaded = await fetch(intent.uploadUrl, {
    method: "PUT",
    headers: intent.headers,
    body: blob,
  });
  if (!uploaded.ok) throw new Error(`Image upload failed (${uploaded.status})`);
  await api.post("/storage/complete", { key: intent.key });
  return { url: intent.key, path: intent.key };
}

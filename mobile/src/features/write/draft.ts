import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Intent } from "../../api/types";

export type DraftPhoto = { id: string; uri: string };
export type Draft = { text: string; mood: string; intent: Intent | null; photos: DraftPhoto[] };

export const emptyDraft: Draft = { text: "", mood: "", intent: null, photos: [] };
const key = (userId: string) => `draft:${userId}`;

/** The draft is saved on the device per account as the writer types. */
export async function loadDraft(userId: string): Promise<Draft> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    return raw ? { ...emptyDraft, ...JSON.parse(raw) } : emptyDraft;
  } catch { return emptyDraft; }
}
export const saveDraft = (userId: string, d: Draft) => AsyncStorage.setItem(key(userId), JSON.stringify(d)).catch(() => undefined);
export const clearDraft = (userId: string) => AsyncStorage.removeItem(key(userId)).catch(() => undefined);

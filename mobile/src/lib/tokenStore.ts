import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** The session token lives in the secure store on devices; the web preview falls back to localStorage. */
export const tokenStore = {
  get: async (key: string) => (Platform.OS === "web" ? globalThis.localStorage?.getItem(key) ?? null : SecureStore.getItemAsync(key)),
  set: async (key: string, value: string) => { if (Platform.OS === "web") globalThis.localStorage?.setItem(key, value); else await SecureStore.setItemAsync(key, value); },
  remove: async (key: string) => { if (Platform.OS === "web") globalThis.localStorage?.removeItem(key); else await SecureStore.deleteItemAsync(key); },
};

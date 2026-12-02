import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { api, setApiToken, setUnauthorizedHandler } from "../api/client";
import { connectSocket, disconnectSocket } from "../api/socket";
import type { Me } from "../api/types";
import { queryClient } from "./query";
import { tokenStore } from "./tokenStore";
import { cancelReminders } from "./reminders";

export type Notice = "SESSION_ENDED" | "ACCOUNT_DELETED" | null;
const TOKEN_KEY = "jwt";
const pendingKey = (id: string) => `onboarding:${id}`;

type State = {
  status: "loading" | "out" | "in";
  token: string | null;
  user: Me | null;
  notice: Notice;
  onboarding: boolean;
  restore: () => Promise<void>;
  signIn: (token: string, user: Me, opts?: { fresh?: boolean }) => Promise<void>;
  signOut: (notice?: Notice) => Promise<void>;
  setUser: (u: Me) => void;
  finishOnboarding: () => Promise<void>;
  clearNotice: () => void;
};

export const useAuth = create<State>((set, get) => ({
  status: "loading",
  token: null,
  user: null,
  notice: null,
  onboarding: false,

  async restore() {
    try {
      const token = await tokenStore.get(TOKEN_KEY);
      if (!token) return set({ status: "out" });
      setApiToken(token);
      const user = await api.get<Me>("/users/me");
      const onboarding = (await AsyncStorage.getItem(pendingKey(user.id))) === "1";
      connectSocket(token);
      set({ status: "in", token, user, onboarding });
    } catch (e: any) {
      if (e?.status === 0 && get().token === null) {
        // Offline at launch: keep the stored session and show the app.
        const token = await tokenStore.get(TOKEN_KEY);
        if (token) { setApiToken(token); return set({ status: "in", token, user: null }); }
      }
      await tokenStore.remove(TOKEN_KEY).catch(() => undefined);
      setApiToken(null);
      set({ status: "out", token: null, user: null });
    }
  },

  async signIn(token, user, opts) {
    await tokenStore.set(TOKEN_KEY, token);
    setApiToken(token);
    if (opts?.fresh) await AsyncStorage.setItem(pendingKey(user.id), "1");
    connectSocket(token);
    set({ status: "in", token, user, notice: null, onboarding: !!opts?.fresh });
  },

  async signOut(notice = null) {
    await tokenStore.remove(TOKEN_KEY).catch(() => undefined);
    setApiToken(null);
    disconnectSocket();
    await cancelReminders();
    queryClient.clear();
    set({ status: "out", token: null, user: null, onboarding: false, notice });
  },

  setUser: (user) => set({ user }),

  async finishOnboarding() {
    const id = get().user?.id;
    if (id) await AsyncStorage.removeItem(pendingKey(id));
    set({ onboarding: false });
  },

  clearNotice: () => set({ notice: null }),
}));

setUnauthorizedHandler(() => {
  if (useAuth.getState().token) void useAuth.getState().signOut("SESSION_ENDED");
});

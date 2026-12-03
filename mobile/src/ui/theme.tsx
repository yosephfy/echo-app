import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold,
} from "@expo-google-fonts/figtree";
import { useFonts } from "expo-font";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { dark, light, Palette } from "./tokens";

export type ThemePref = "system" | "light" | "dark";
const KEY = "appearance";

type Ctx = {
  colors: Palette;
  scheme: "light" | "dark";
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
  ready: boolean;
};

const ThemeContext = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>("system");
  // Fraunces at text optical sizes (19 for people's words, 24 for titles), as the boards render it.
  const [loaded] = useFonts({
    Fraunces_19pt_400Regular: require("../../assets/fonts/Fraunces_19pt-Regular.ttf"),
    Fraunces_24pt_600SemiBold: require("../../assets/fonts/Fraunces_24pt-SemiBold.ttf"),
    Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold,
  });
  const [prefLoaded, setPrefLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v === "light" || v === "dark" || v === "system") setPrefState(v); })
      .finally(() => setPrefLoaded(true));
  }, []);

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    AsyncStorage.setItem(KEY, p).catch(() => undefined);
  }, []);

  const scheme: "light" | "dark" = pref === "system" ? (system === "dark" ? "dark" : "light") : pref;
  const value = useMemo<Ctx>(
    () => ({ colors: scheme === "dark" ? dark : light, scheme, pref, setPref, ready: loaded && prefLoaded }),
    [scheme, pref, setPref, loaded, prefLoaded],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Ctx {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

/** Builds a StyleSheet once per theme. */
export function useStyles<T>(factory: (c: Palette) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors]);
}

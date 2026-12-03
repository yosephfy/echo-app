import "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { LogBox } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import RootNavigator from "./src/app/RootNavigator";
import { queryClient } from "./src/lib/query";
import { ToastProvider } from "./src/ui/feedback";
import { ThemeProvider, useTheme } from "./src/ui/theme";

// Unsigned simulator builds have no keychain entitlement, so expo-notifications logs this on every launch.
// The red toast covers the bottom buttons during UI tests; the message is harmless and dev-only.
LogBox.ignoreLogs(["[expo-notifications] Error reading persisted server registration info"]);

function Shell() {
  const { scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <RootNavigator />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>
              <Shell />
            </ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

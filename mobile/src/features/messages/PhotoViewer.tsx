import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiToken } from "../../api/client";
import type { RootParams } from "../../app/types";
import { useOffline } from "../../lib/useOffline";
import { Button } from "../../ui/button";
import { Icon, Ripple } from "../../ui/icons";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";
import { font } from "../../ui/tokens";

const BG = "#0A0D10";

/** Dark in both themes, as a photo viewer should be. Pinch to zoom; pull down to close. */
export default function PhotoViewer({ navigation, route }: NativeStackScreenProps<RootParams, "PhotoViewer">) {
  const { colors } = useTheme();
  const offline = useOffline();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const local = !route.params.url.startsWith("http");
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <SafeAreaView edges={["top"]} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingLeft: 16, paddingRight: 8, paddingTop: 4, zIndex: 2 }}>
        <Text style={{ color: "#fff", fontSize: 14, fontFamily: font.sansSemi, fontVariant: ["tabular-nums"] }}>{route.params.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} hitSlop={12}
          style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
          <Icon name="close" color="#fff" />
        </Pressable>
      </SafeAreaView>
      <View style={{ flex: 1, marginVertical: 16 }} onLayout={(e) => setBox(e.nativeEvent.layout)}>
        <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent alwaysBounceVertical
          contentContainerStyle={{ width: box.width, height: box.height, alignItems: "center", justifyContent: "center" }}
          onScrollEndDrag={(e) => { if ((e.nativeEvent.zoomScale ?? 1) <= 1 && e.nativeEvent.contentOffset.y < -80) navigation.goBack(); }}>
          {state === "failed" ? (
            offline ? (
              <View style={{ alignItems: "center", gap: 10, paddingHorizontal: 32 }}>
                <Ripple size={56} color={colors.primary} />
                <Text variant="title" style={{ color: "#fff" }}>You're offline</Text>
                <Text style={{ color: "#fff", textAlign: "center" }}>Reconnect to see this photo.</Text>
              </View>
            ) : (
              <View style={{ alignItems: "center", gap: 12 }}>
                <Ripple size={56} color={colors.error} dashed />
                <Text variant="title" style={{ color: "#fff" }}>Couldn't load this photo</Text>
                <Button label="Try again" onPress={() => { setState("loading"); setAttempt((a) => a + 1); }} />
              </View>
            )
          ) : (
            <>
              <Image key={attempt} source={{ uri: route.params.url, headers: local ? undefined : { Authorization: `Bearer ${getApiToken()}` } }}
                style={{ width: box.width, height: box.height }} resizeMode="contain"
                onLoad={() => setState("ready")} onError={() => setState("failed")} />
              {state === "loading" ? <View style={{ position: "absolute", width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)" }} /> : null}
            </>
          )}
        </ScrollView>
      </View>
      <SafeAreaView edges={["bottom"]}>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, textAlign: "center", paddingBottom: 24 }}>Pinch to zoom. Swipe down to close.</Text>
      </SafeAreaView>
    </View>
  );
}

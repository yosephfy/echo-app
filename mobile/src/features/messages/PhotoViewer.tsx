import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import { Image, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getApiToken } from "../../api/client";
import type { RootParams } from "../../app/types";
import { Button } from "../../ui/button";
import { Icon } from "../../ui/icons";
import { Text } from "../../ui/text";

/** Dark in both themes, as a photo viewer should be. */
export default function PhotoViewer({ navigation, route }: NativeStackScreenProps<RootParams, "PhotoViewer">) {
  const { width, height } = useWindowDimensions();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const local = !route.params.url.startsWith("http");
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <SafeAreaView edges={["top"]} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 8, zIndex: 2 }}>
        <Text variant="label" style={{ color: "#fff" }}>{route.params.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} hitSlop={12}><Icon name="close" color="#fff" /></Pressable>
      </SafeAreaView>
      <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent contentContainerStyle={{ width, height: height * 0.8, justifyContent: "center" }}>
        {state === "failed" ? (
          <View style={{ alignItems: "center", gap: 12 }}>
            <Text variant="title" style={{ color: "#fff" }}>Couldn't load this photo</Text>
            <Button label="Try again" onPress={() => { setState("loading"); setAttempt((a) => a + 1); }} />
          </View>
        ) : (
          <Image key={attempt} source={{ uri: route.params.url, headers: local ? undefined : { Authorization: `Bearer ${getApiToken()}` } }}
            style={{ width, height: height * 0.8 }} resizeMode="contain" onLoad={() => setState("ready")} onError={() => setState("failed")} />
        )}
      </ScrollView>
      <Text variant="small" style={{ color: "#fff", textAlign: "center", position: "absolute", bottom: 32, left: 0, right: 0 }}>Pinch to zoom.</Text>
    </View>
  );
}

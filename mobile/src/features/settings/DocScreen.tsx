import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { View } from "react-native";
import type { RootParams } from "../../app/types";
import { ScrollBody, Screen, TopBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { ABOUT, Block, HELP } from "./content";

function Doc({ blocks }: { blocks: Block[] }) {
  return (
    <View style={{ gap: 8 }}>
      {blocks.map((b, i) =>
        "h" in b ? <Text key={i} variant="title" style={{ fontSize: 19, marginTop: 12 }}>{b.h}</Text>
        : "p" in b ? <Text key={i} tone="muted">{b.p}</Text>
        : <View key={i} style={{ gap: 4 }}>{b.ul.map((li, j) => <Text key={j} tone="muted">{"•  "}{li}</Text>)}</View>)}
    </View>
  );
}

export function HelpScreen({ navigation }: NativeStackScreenProps<RootParams, "Help">) {
  return <Screen><TopBar title="Help" onBack={() => navigation.goBack()} /><ScrollBody><Doc blocks={HELP} /></ScrollBody></Screen>;
}
export function AboutScreen({ navigation }: NativeStackScreenProps<RootParams, "About">) {
  return <Screen><TopBar title="About" onBack={() => navigation.goBack()} /><ScrollBody><Doc blocks={ABOUT} /></ScrollBody></Screen>;
}

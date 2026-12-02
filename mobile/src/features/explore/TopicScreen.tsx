import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { useTopicPosts } from "../../api/queries";
import type { RootParams } from "../../app/types";
import { EmptyState } from "../../ui/feedback";
import { Screen, TopBar } from "../../ui/layout";
import { Text } from "../../ui/text";
import { PostList } from "../read/FeedScreen";

export default function TopicScreen({ navigation, route }: NativeStackScreenProps<RootParams, "Topic">) {
  const { kind, value } = route.params;
  const q = useTopicPosts(kind, value);
  const count = q.data?.pages[0]?.count;
  const title = kind === "hashtag" ? `#${value}` : value;
  const sub = count === undefined ? "" : kind === "hashtag"
    ? `${count.toLocaleString()} ${count === 1 ? "post" : "posts"}, newest first`
    : `${count.toLocaleString()} ${count === 1 ? "post" : "posts"} felt ${value}, newest first`;
  return (
    <Screen>
      <TopBar title={title} onBack={() => navigation.goBack()} />
      {sub ? <Text variant="caption" style={{ paddingHorizontal: 16 }}>{sub}</Text> : null}
      <PostList query={q as any} empty={<EmptyState title="No posts here yet" body="When someone writes about this, it will appear here." />} />
    </Screen>
  );
}

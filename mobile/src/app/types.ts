import type { Post } from "../api/types";

export type RootParams = {
  // signed out
  Welcome: undefined;
  SignIn: undefined;
  SignUp: undefined;
  VerifyEmail: { email: string };
  ForgotPassword: undefined;
  // signed in
  Onboarding: undefined;
  Tabs: undefined;
  Composer: undefined;
  PostDetail: { id: string; post?: Post };
  Activity: undefined;
  Topic: { kind: "mood" | "hashtag"; value: string };
  Author: { handle: string };
  Report: { postId: string };
  ChatThread: { id: string; peerId?: string; peerHandle?: string; peerAvatarId?: string };
  NewChat: undefined;
  PhotoViewer: { url: string; title: string };
  Settings: undefined;
  Password: undefined;
  DeleteAccount: undefined;
  Help: undefined;
  About: undefined;
  Blocked: undefined;
};

export type TabParams = { Read: undefined; Explore: undefined; Messages: undefined; You: undefined };

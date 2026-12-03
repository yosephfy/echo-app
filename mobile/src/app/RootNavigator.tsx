import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useEffect } from "react";
import { View } from "react-native";
import ForgotPassword from "../features/auth/ForgotPassword";
import SignIn from "../features/auth/SignIn";
import SignUp from "../features/auth/SignUp";
import VerifyEmail from "../features/auth/VerifyEmail";
import Welcome from "../features/auth/Welcome";
import ActivityScreen from "../features/activity/ActivityScreen";
import ExploreScreen from "../features/explore/ExploreScreen";
import TopicScreen from "../features/explore/TopicScreen";
import ChatThread from "../features/messages/ChatThread";
import MessagesList from "../features/messages/MessagesList";
import NewChat from "../features/messages/NewChat";
import PhotoViewer from "../features/messages/PhotoViewer";
import Onboarding from "../features/onboarding/Onboarding";
import AuthorProfile from "../features/profile/AuthorProfile";
import FeedScreen from "../features/read/FeedScreen";
import PostDetail from "../features/read/PostDetail";
import ReportScreen from "../features/read/ReportScreen";
import Blocked from "../features/settings/Blocked";
import DeleteAccount from "../features/settings/DeleteAccount";
import { AboutScreen, HelpScreen } from "../features/settings/DocScreen";
import PasswordScreen from "../features/settings/PasswordScreen";
import SettingsHome from "../features/settings/SettingsHome";
import Composer from "../features/write/Composer";
import YouScreen from "../features/you/YouScreen";
import { useAuth } from "../lib/auth";
import { Ripple } from "../ui/icons";
import { useTheme } from "../ui/theme";
import TabBar from "./TabBar";
import type { RootParams, TabParams } from "./types";

const Stack = createNativeStackNavigator<RootParams>();
const Tab = createBottomTabNavigator<TabParams>();

function Tabs() {
  return (
    <Tab.Navigator tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Read" component={FeedScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Messages" component={MessagesList} />
      <Tab.Screen name="You" component={YouScreen} />
    </Tab.Navigator>
  );
}

function Splash() {
  const { colors } = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}><Ripple size={96} color={colors.primary} /></View>;
}

export default function RootNavigator() {
  const { colors, ready, scheme } = useTheme();
  const status = useAuth((s) => s.status);
  const onboarding = useAuth((s) => s.onboarding);
  const restore = useAuth((s) => s.restore);
  useEffect(() => { void restore(); }, [restore]);

  if (!ready || status === "loading") return <Splash />;
  return (
    <NavigationContainer theme={{ ...DefaultTheme, dark: scheme === "dark", colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg, text: colors.ink, border: colors.line, primary: colors.primary } }}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
        {status === "out" ? (
          <>
            <Stack.Screen name="Welcome" component={Welcome} />
            <Stack.Screen name="SignIn" component={SignIn} />
            <Stack.Screen name="SignUp" component={SignUp} />
            <Stack.Screen name="VerifyEmail" component={VerifyEmail} />
            <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
          </>
        ) : onboarding ? (
          <Stack.Screen name="Onboarding" component={Onboarding} />
        ) : (
          <>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="Composer" component={Composer} options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
            <Stack.Screen name="PostDetail" component={PostDetail} />
            <Stack.Screen name="Report" component={ReportScreen} options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
            <Stack.Screen name="Activity" component={ActivityScreen} />
            <Stack.Screen name="Topic" component={TopicScreen} />
            <Stack.Screen name="Author" component={AuthorProfile} />
            <Stack.Screen name="ChatThread" component={ChatThread} />
            <Stack.Screen name="NewChat" component={NewChat} />
            <Stack.Screen name="PhotoViewer" component={PhotoViewer} options={{ presentation: "fullScreenModal", animation: "fade" }} />
            <Stack.Screen name="Settings" component={SettingsHome} />
            <Stack.Screen name="Password" component={PasswordScreen} />
            <Stack.Screen name="DeleteAccount" component={DeleteAccount} />
            <Stack.Screen name="Help" component={HelpScreen} />
            <Stack.Screen name="About" component={AboutScreen} />
            <Stack.Screen name="Blocked" component={Blocked} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const REMINDERS_KEY = "local_cooldown_reminders_enabled";
const CHANNEL_ID = "cooldown-reminders";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function localRemindersEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(REMINDERS_KEY)) !== "false";
}

export async function setLocalRemindersEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(REMINDERS_KEY, String(enabled));
  if (!enabled && Platform.OS !== "web") {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

export async function cancelCooldownReminders(): Promise<void> {
  if (Platform.OS !== "web") await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleCooldownReminders(): Promise<void> {
  if (Platform.OS === "web" || !(await localRemindersEnabled())) return;

  const existing = await Notifications.getPermissionsAsync();
  const granted = existing.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Cooldown reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Almost time to share again",
      body: "You can share another secret in three hours.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 21 * 60 * 60,
      channelId: CHANNEL_ID,
    },
  });
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Ready to share?",
      body: "Your 24-hour cooldown has ended.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 24 * 60 * 60,
      channelId: CHANNEL_ID,
    },
  });
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const KEY = "reminder_enabled";
const ID = "next-post-open";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function remindersEnabled() {
  return (await AsyncStorage.getItem(KEY)) !== "false";
}

export async function setRemindersEnabled(on: boolean) {
  await AsyncStorage.setItem(KEY, String(on));
  if (!on) await cancelReminders();
}

/** True when the device setting forbids notifications. */
export async function notificationsBlocked() {
  if (Platform.OS === "web") return false;
  const p = await Notifications.getPermissionsAsync();
  return !p.granted && p.canAskAgain === false;
}

export async function cancelReminders() {
  if (Platform.OS === "web") return;
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
}

/** One reminder, when the next post opens. Replaces any earlier one. */
export async function scheduleNextPostReminder(opensAt: Date) {
  if (Platform.OS === "web" || !(await remindersEnabled())) return;
  if (opensAt.getTime() <= Date.now()) return;
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return;
  await cancelReminders();
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: "Your next post is open", body: "You can write today's post now." },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: opensAt },
  });
}

import React, { useEffect, useState } from "react";
import { SectionListData } from "react-native";
import SectionedSettingsList from "../../components/SectionedSettingsList";
import { SettingsRowProps } from "../../components/SettingRow";
import {
  localRemindersEnabled,
  setLocalRemindersEnabled,
} from "../../utils/localReminders";

const NotificationsScreen = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    localRemindersEnabled().then(setEnabled).catch(console.warn);
  }, []);

  const MENU_ITEMS: SectionListData<SettingsRowProps<any>>[] = [
    {
      key: "On-device reminders",
      data: [
        {
          type: "switch",
          label: "Cooldown reminders",
          icon: "bell",
          options: {
            value: enabled,
            onValueChange: async (next: boolean) => {
              await setLocalRemindersEnabled(next);
              setEnabled(next);
            },
          },
        } as SettingsRowProps<"switch">,
      ],
    },
  ];

  return <SectionedSettingsList sections={MENU_ITEMS} />;
};

export default NotificationsScreen;

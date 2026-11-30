import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { SectionListData } from "react-native";
import SectionedSettingsList from "../../components/SectionedSettingsList";
import { SettingsRowProps } from "../../components/SettingRow";
import { useSetting } from "../../hooks/useSetting";
import { AccountSettingsStackParamList } from "../../navigation/AccountScreenNavigator";

type Props = NativeStackScreenProps<AccountSettingsStackParamList, "Display">;
const DisplayScreen = ({ navigation }: Props) => {
  const [value_theme, set_Theme, meta_theme] =
    useSetting<string>("appearance.theme");

  const MENU_ITEMS: SectionListData<SettingsRowProps<any>>[] = [
    {
      key: "Appearance",
      data: [
        {
          type: "dropdown",
          icon: "color-palette",
          label: meta_theme.label ?? "Appearance",
          options: {
            items: (meta_theme.options ?? []).map((o) => ({
              label: o.label,
              value: o.value,
            })),
            selected: value_theme ?? meta_theme.defaultValue ?? "",
            onSelect: (v: string) => set_Theme(v),
          },
        } as SettingsRowProps<"dropdown">,

      ],
    },
  ];

  return <SectionedSettingsList sections={MENU_ITEMS} />;
};

export default DisplayScreen;

// mobile/src/screens/Settings/SettingsHomeScreen.tsx
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { FlatList, SafeAreaView, StyleSheet, View } from "react-native";
import { SettingsRow, SettingsRowProps } from "../../components/SettingRow";
import useAsyncAction from "../../hooks/useAsyncAction";
import useOnboard from "../../hooks/useOnboard";
import { AccountSettingsStackParamList } from "../../navigation/AccountScreenNavigator";
import { useTheme } from "../../theme/ThemeContext";

type Props = NativeStackScreenProps<
  AccountSettingsStackParamList,
  "SettingsHome"
>;

export default function SettingsHomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { logout } = useOnboard();
  const [signOut, { loading }] = useAsyncAction(
    async () => await logout(),
    (e) => alert("Sign Out Failed: " + e.message)
  );

  const MENU_ITEMS: SettingsRowProps<any>[] = [
    {
      type: "navigation",
      icon: "circle-user",
      label: "Account",
      options: {
        route: "Account",
        navigation,
      },
    } as SettingsRowProps<"navigation">,
    {
      type: "navigation",
      icon: "bell",
      label: "Notifications",
      options: {
        route: "Notifications",
        navigation,
      },
    } as SettingsRowProps<"navigation">,
    {
      type: "navigation",
      icon: "screen-smartphone",
      label: "Display",
      options: {
        route: "Display",
        navigation,
      },
    } as SettingsRowProps<"navigation">,

    {
      type: "navigation",
      icon: "file-document",
      label: "About & Terms",
      options: {
        route: "About",
        navigation,
      },
    },
    {
      type: "navigation",
      icon: "help",
      label: "Help",
      options: {
        route: "Help",
        navigation,
      },
    } as SettingsRowProps<"navigation">,
    {
      type: "button",
      icon: "logout",
      label: "Sign Out",
      options: {
        onPress: signOut,
        buttonText: "Sign Out",
      },
    } as SettingsRowProps<"button">,
    {
      type: "info",
      label: "App Version",
      options: {
        value: "1.0.0",
      },
      disabled: true,
    } as SettingsRowProps<"info">,

  ];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <FlatList
        data={MENU_ITEMS}
        keyExtractor={(item) => item.label}
        renderItem={({ item }) => (
          <SettingsRow
            label={item.label}
            type={item.type}
            options={item.options}
            disabled={item.disabled}
            icon={item.icon}
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.outline }]} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 68, // align under text not icon
  },
});

import { Tabs } from "expo-router";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: "#121315",
          borderBottomColor: "#222325",
          borderBottomWidth: 1
        },
        headerTintColor: "#faf8f9",
        headerTitleStyle: { fontWeight: "500" },
        tabBarStyle: {
          backgroundColor: "#121315",
          borderTopColor: "#222325",
          borderTopWidth: 1
        },
        tabBarActiveTintColor: "#faf8f9",
        tabBarInactiveTintColor: "#d6d6d5"
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Lookup" }} />
      <Tabs.Screen name="blocklist" options={{ title: "Blocklist" }} />
      <Tabs.Screen name="sms" options={{ title: "SMS Filter" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

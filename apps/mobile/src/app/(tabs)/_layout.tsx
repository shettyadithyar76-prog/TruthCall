import { Tabs } from "expo-router";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#090d16" },
        headerTintColor: "#f8fafc",
        tabBarStyle: { backgroundColor: "#090d16", borderTopColor: "#1e293b" },
        tabBarActiveTintColor: "#38bdf8",
        tabBarInactiveTintColor: "#94a3b8"
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Lookup" }} />
      <Tabs.Screen name="blocklist" options={{ title: "Blocklist" }} />
      <Tabs.Screen name="sms" options={{ title: "SMS Filter" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

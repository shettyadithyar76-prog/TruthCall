import { Tabs } from "expo-router";
import { ThemeProvider, useTheme } from "../../theme";

function TabsShell() {
  const { theme } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.surface,
          borderBottomColor: theme.border,
          borderBottomWidth: 1
        },
        headerTintColor: theme.text,
        headerTitleStyle: { fontWeight: "500" },
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1
        },
        tabBarActiveTintColor: theme.mode === "light" ? theme.accent : theme.text,
        tabBarInactiveTintColor: theme.textMuted
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Lookup" }} />
      <Tabs.Screen name="community" options={{ title: "Community" }} />
      <Tabs.Screen name="blocklist" options={{ title: "Blocklist" }} />
      <Tabs.Screen name="sms" options={{ title: "SMS Filter" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

export default function TabLayout() {
  return (
    <ThemeProvider>
      <TabsShell />
    </ThemeProvider>
  );
}

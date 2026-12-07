import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { ThemeProvider, useTheme } from "../../theme";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";

function HamburgerIcon({ color }: { color: string }) {
  return (
    <View style={styles.burgerWrap}>
      <View style={[styles.burgerBar, { backgroundColor: color }]} />
      <View style={[styles.burgerBar, { backgroundColor: color }]} />
      <View style={[styles.burgerBar, { backgroundColor: color }]} />
    </View>
  );
}

function HeaderSignInButton() {
  const { theme } = useTheme();
  const router = useRouter();
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function sync() {
      const token = await SecureStore.getItemAsync("truthcall_token").catch(() => null);
      if (!token) {
        if (active) setLabel(null);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/v1/profiles/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          if (active) setLabel("Account");
          return;
        }
        const data = (await res.json()) as {
          phoneE164?: string;
          profile?: { displayName?: string | null } | null;
        };
        if (active) {
          setLabel(data.profile?.displayName?.trim() || data.phoneE164 || "Account");
        }
      } catch {
        if (active) setLabel("Account");
      }
    }
    void sync();
    const timer = setInterval(() => void sync(), 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <Pressable
      onPress={() => router.push("/(tabs)/profile")}
      style={{
        marginRight: 16,
        backgroundColor: label ? theme.surfaceCard : theme.accent,
        borderColor: label ? theme.border : theme.accent,
        borderWidth: 1,
        borderRadius: theme.controlRadius,
        paddingHorizontal: 14,
        paddingVertical: 6
      }}
    >
      <Text
        style={{
          color: label ? theme.text : theme.accentText,
          fontSize: 12,
          fontWeight: "600"
        }}
        numberOfLines={1}
      >
        {label ?? "Sign In"}
      </Text>
    </Pressable>
  );
}

function DrawerMenu({
  visible,
  onClose
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { theme, mode, setMode } = useTheme();
  const router = useRouter();

  const navItems = [
    { label: "Lookup", route: "/(tabs)" as const },
    { label: "Community Directory", route: "/(tabs)/community" as const },
    { label: "Offline Blocklist", route: "/(tabs)/blocklist" as const },
    { label: "On-Device SMS Filter", route: "/(tabs)/sms" as const },
    { label: "Dashboard & My Account", route: "/(tabs)/profile" as const }
  ];

  function go(route: (typeof navItems)[number]["route"]) {
    onClose();
    router.push(route);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: theme.surface,
              borderRightColor: theme.border
            }
          ]}
        >
          <View style={styles.drawerTop}>
            <Pressable
              onPress={onClose}
              style={[
                styles.closeBtn,
                {
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceCard,
                  borderRadius: theme.controlRadius
                }
              ]}
            >
              <Text style={[styles.closeText, { color: theme.text }]}>✕</Text>
            </Pressable>
            <Text style={[styles.brandText, { color: theme.text }]}>TruthCall</Text>
          </View>

          <View style={styles.navList}>
            {navItems.map((item) => (
              <Pressable
                key={item.label}
                onPress={() => go(item.route)}
                style={[
                  styles.navItem,
                  {
                    borderColor: theme.border,
                    backgroundColor: theme.surfaceCard,
                    borderRadius: theme.cardRadius
                  }
                ]}
              >
                <Text style={[styles.navText, { color: theme.text }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.drawerFooter, { borderTopColor: theme.border }]}>
            <Text style={[styles.footerLabel, { color: theme.textMuted }]}>SETTINGS · THEME</Text>
            <View style={styles.themeRow}>
              {(["light", "dark"] as const).map((item) => {
                const active = mode === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setMode(item)}
                    style={[
                      styles.themeBtn,
                      {
                        backgroundColor: active ? theme.accent : theme.bg,
                        borderColor: active ? theme.accent : theme.border,
                        borderRadius: theme.controlRadius
                      }
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? theme.accentText : theme.textSecondary,
                        fontSize: 13,
                        fontWeight: "600"
                      }}
                    >
                      {item === "light" ? "Light" : "Dark"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
        <Pressable style={styles.scrimDismiss} onPress={onClose} />
      </View>
    </Modal>
  );
}

function TabGlyph({ label, focused, color }: { label: string; focused: boolean; color: string }) {
  return (
    <Text style={{ fontSize: focused ? 13 : 12, color, fontWeight: "700" }}>
      {label}
    </Text>
  );
}

function TabsShell() {
  const { theme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <DrawerMenu visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.surface,
            borderBottomColor: theme.border,
            borderBottomWidth: 1
          },
          headerTintColor: theme.text,
          headerTitleStyle: { fontWeight: "600" },
          headerLeft: () => (
            <Pressable
              onPress={() => setDrawerOpen(true)}
              style={{ marginLeft: 16, padding: 6 }}
              accessibilityLabel="Open navigation menu"
            >
              <HamburgerIcon color={theme.text} />
            </Pressable>
          ),
          headerRight: () => <HeaderSignInButton />,
          tabBarStyle: {
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            borderTopWidth: 1,
            height: 58,
            paddingBottom: 6,
            paddingTop: 6
          },
          tabBarActiveTintColor: theme.mode === "light" ? theme.accent : theme.text,
          tabBarInactiveTintColor: theme.textMuted
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Lookup",
            tabBarIcon: ({ focused, color }) => <TabGlyph label="ID" focused={focused} color={color} />
          }}
        />
        <Tabs.Screen
          name="community"
          options={{
            title: "Community",
            tabBarIcon: ({ focused, color }) => <TabGlyph label="C" focused={focused} color={color} />
          }}
        />
        <Tabs.Screen
          name="blocklist"
          options={{
            title: "Blocklist",
            tabBarIcon: ({ focused, color }) => <TabGlyph label="B" focused={focused} color={color} />
          }}
        />
        <Tabs.Screen
          name="sms"
          options={{
            title: "SMS",
            tabBarIcon: ({ focused, color }) => <TabGlyph label="S" focused={focused} color={color} />
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ focused, color }) => <TabGlyph label="D" focused={focused} color={color} />
          }}
        />
      </Tabs>
    </>
  );
}

export default function TabLayout() {
  return (
    <ThemeProvider>
      <TabsShell />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  burgerWrap: { width: 22, gap: 4.5, justifyContent: "center" },
  burgerBar: { height: 2, width: 22, borderRadius: 2 },
  backdrop: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.45)"
  },
  drawer: {
    width: "76%",
    maxWidth: 300,
    height: "100%",
    borderRightWidth: 1,
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 28,
    justifyContent: "space-between"
  },
  scrimDismiss: { flex: 1 },
  drawerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  closeText: { fontSize: 15, fontWeight: "600" },
  brandText: { fontSize: 18, fontWeight: "600" },
  navList: { gap: 10, flex: 1 },
  navItem: {
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14
  },
  navText: { fontSize: 15, fontWeight: "500" },
  drawerFooter: {
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 10
  },
  footerLabel: { fontSize: 11, letterSpacing: 1.2, fontWeight: "600" },
  themeRow: { flexDirection: "row", gap: 8 },
  themeBtn: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center"
  }
});

import { useEffect, useRef, useState } from "react";
import { Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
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

function ThemeSquashSwitch({
  mode,
  onToggle,
  theme
}: {
  mode: "light" | "dark";
  onToggle: () => void;
  theme: ReturnType<typeof useTheme>["theme"];
}) {
  const isDark = mode === "dark";
  const slideAnim = useRef(new Animated.Value(isDark ? 1 : 0)).current;
  const scaleXAnim = useRef(new Animated.Value(1)).current;
  const scaleYAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: isDark ? 1 : 0,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6
      }),
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleXAnim, { toValue: 1.28, duration: 120, useNativeDriver: true }),
          Animated.timing(scaleYAnim, { toValue: 0.82, duration: 120, useNativeDriver: true })
        ]),
        Animated.parallel([
          Animated.spring(scaleXAnim, { toValue: 1, useNativeDriver: true, speed: 20 }),
          Animated.spring(scaleYAnim, { toValue: 1, useNativeDriver: true, speed: 20 })
        ])
      ])
    ]).start();
  }, [isDark, slideAnim, scaleXAnim, scaleYAnim]);

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 6
      }}
    >
      <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600" }}>
        {isDark ? "Dark Mode" : "Light Mode"}
      </Text>
      <View
        style={{
          width: 56,
          height: 30,
          borderRadius: 15,
          backgroundColor: theme.bg,
          borderWidth: 1,
          borderColor: theme.border,
          padding: 3,
          justifyContent: "center"
        }}
      >
        <Animated.View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: theme.accent,
            transform: [
              {
                translateX: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 26]
                })
              },
              { scaleX: scaleXAnim },
              { scaleY: scaleYAnim }
            ]
          }}
        />
      </View>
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
            <ThemeSquashSwitch mode={mode} onToggle={() => setMode(mode === "dark" ? "light" : "dark")} theme={theme} />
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
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function check() {
      const token = await SecureStore.getItemAsync("truthcall_token").catch(() => null);
      if (!active) return;
      setHasToken(Boolean(token));
      if (!token && pathname !== "/profile" && pathname !== "/(tabs)/profile") {
        router.replace("/(tabs)/profile");
      }
    }
    void check();
    const timer = setInterval(() => void check(), 1500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pathname, router]);

  const isSignedIn = hasToken === true;

  return (
    <>
      {isSignedIn && <DrawerMenu visible={drawerOpen} onClose={() => setDrawerOpen(false)} />}
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.surface,
            borderBottomColor: theme.border,
            borderBottomWidth: 1
          },
          headerTintColor: theme.text,
          headerTitleStyle: { fontWeight: "600" },
          headerLeft: () =>
            isSignedIn ? (
              <Pressable
                onPress={() => setDrawerOpen(true)}
                style={{ marginLeft: 16, padding: 6 }}
                accessibilityLabel="Open navigation menu"
              >
                <HamburgerIcon color={theme.text} />
              </Pressable>
            ) : null,
          headerRight: () => (isSignedIn ? <HeaderSignInButton /> : null),
          tabBarStyle: isSignedIn
            ? {
                backgroundColor: theme.surface,
                borderTopColor: theme.border,
                borderTopWidth: 1,
                height: 58,
                paddingBottom: 6,
                paddingTop: 6
              }
            : { display: "none" },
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

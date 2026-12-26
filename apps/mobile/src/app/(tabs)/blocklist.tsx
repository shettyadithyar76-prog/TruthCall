import { useEffect, useRef, useState } from "react";
import { Animated, View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { listOfflineSpam, upsertOfflineSpamBatch, type OfflineSpamRecord } from "../../services/offlineDb";
import { useTheme } from "../../theme";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";

export default function BlocklistScreen() {
  const { theme } = useTheme();
  const [items, setItems] = useState<OfflineSpamRecord[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    void listOfflineSpam().then(setItems);
  }, []);

  async function syncNow() {
    setSyncing(true);
    setStatus("Syncing...");
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 900,
      useNativeDriver: false
    }).start();
    try {
      const res = await fetch(`${API_URL}/v1/sync/blocklist?minScore=1`);
      if (!res.ok) throw new Error("Sync failed");
      const data = (await res.json()) as { items: OfflineSpamRecord[] };
      await upsertOfflineSpamBatch(data.items ?? []);
      const refreshed = await listOfflineSpam();
      setItems(refreshed);
      setStatus(`Synced ${data.items?.length ?? 0} spam numbers for offline screening.`);
    } catch {
      setStatus("Sync failed (check API connection).");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.title, { color: theme.text }]}>Offline Spam Blocklist</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Stored locally in SQLite so CallScreeningService blocks known scams with zero network latency.
      </Text>
      <Pressable
        disabled={syncing}
        style={[
          styles.button,
          {
            backgroundColor: theme.accent,
            borderColor: theme.mode === "light" ? theme.accent : theme.border,
            borderRadius: theme.controlRadius,
            overflow: "hidden"
          }
        ]}
        onPress={syncNow}
      >
        {syncing ? (
          <View style={{ width: "100%", alignItems: "center", gap: 6 }}>
            <Text style={[styles.buttonText, { color: theme.accentText }]}>Syncing Blocklist...</Text>
            <View style={{ width: "60%", height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" }}>
              <Animated.View
                style={{
                  height: 4,
                  backgroundColor: "#ffffff",
                  width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["15%", "100%"] })
                }}
              />
            </View>
          </View>
        ) : (
          <Text style={[styles.buttonText, { color: theme.accentText }]}>Sync Community Blocklist</Text>
        )}
      </Pressable>
      {status && <Text style={[styles.status, { color: theme.textMuted }]}>{status}</Text>}
      <FlatList
        data={items}
        keyExtractor={(item) => item.phoneE164}
        renderItem={({ item }) => (
          <View
            style={[
              styles.row,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: theme.cardRadius
              }
            ]}
          >
            <Text style={[styles.phone, { color: theme.text }]}>{item.phoneE164}</Text>
            <View
              style={[
                styles.badge,
                { backgroundColor: theme.spam, borderRadius: theme.controlRadius }
              ]}
            >
              <Text style={[styles.badgeText, { color: theme.accentText }]}>{item.spamScore}/100</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: "500" },
  subtitle: { fontSize: 14, lineHeight: 20 },
  button: {
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center"
  },
  buttonText: { fontSize: 14, fontWeight: "500" },
  status: { fontSize: 13 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    padding: 14,
    marginBottom: 8
  },
  phone: { fontWeight: "500", fontVariant: ["tabular-nums"] },
  badge: { paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: "500", fontVariant: ["tabular-nums"] }
});

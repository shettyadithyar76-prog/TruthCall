import { useEffect, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { listOfflineSpam, upsertOfflineSpamBatch, type OfflineSpamRecord } from "../../services/offlineDb";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";

export default function BlocklistScreen() {
  const [items, setItems] = useState<OfflineSpamRecord[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    void listOfflineSpam().then(setItems);
  }, []);

  async function syncNow() {
    setStatus("Syncing...");
    try {
      const res = await fetch(`${API_URL}/v1/sync/blocklist?minScore=1`);
      const data = (await res.json()) as { items: OfflineSpamRecord[] };
      await upsertOfflineSpamBatch(data.items ?? []);
      const refreshed = await listOfflineSpam();
      setItems(refreshed);
      setStatus(`Synced ${data.items?.length ?? 0} spam numbers for offline screening.`);
    } catch {
      setStatus("Sync failed (check API connection).");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Offline Spam Blocklist</Text>
      <Text style={styles.subtitle}>
        Stored locally in SQLite so CallScreeningService blocks known scams with zero network latency.
      </Text>
      <Pressable style={styles.button} onPress={syncNow}>
        <Text style={styles.buttonText}>Sync Community Blocklist</Text>
      </Pressable>
      {status && <Text style={styles.status}>{status}</Text>}
      <FlatList
        data={items}
        keyExtractor={(item) => item.phoneE164}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.phone}>{item.phoneE164}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.spamScore}/100</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a0c", padding: 24, gap: 12 },
  title: { color: "#faf8f9", fontSize: 24, fontWeight: "500" },
  subtitle: { color: "#e5e5e4", fontSize: 14, lineHeight: 20 },
  button: {
    backgroundColor: "#16161a",
    borderColor: "#222325",
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center"
  },
  buttonText: { color: "#fcfcfd", fontSize: 14, fontWeight: "500" },
  status: { color: "#d6d6d5", fontSize: 13 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 14,
    marginBottom: 8
  },
  phone: { color: "#faf8f9", fontWeight: "500", fontVariant: ["tabular-nums"] },
  badge: { backgroundColor: "#c8303a", paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: "#faf8f9", fontSize: 12, fontWeight: "500", fontVariant: ["tabular-nums"] }
});

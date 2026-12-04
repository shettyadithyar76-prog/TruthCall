import { useEffect, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { listOfflineSpam, upsertOfflineSpamBatch, type OfflineSpamRecord } from "../../services/offlineDb";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

export default function BlocklistScreen() {
  const [items, setItems] = useState<OfflineSpamRecord[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    void listOfflineSpam().then(setItems);
  }, []);

  async function syncNow() {
    setStatus("Syncing...");
    try {
      const res = await fetch(`${API_URL}/v1/sync/blocklist?minScore=70`);
      const data = (await res.json()) as { items: OfflineSpamRecord[] };
      await upsertOfflineSpamBatch(data.items ?? []);
      const refreshed = await listOfflineSpam();
      setItems(refreshed);
      setStatus(`Synced ${data.items?.length ?? 0} high-spam numbers for offline screening.`);
    } catch {
      setStatus("Sync failed (check API connection).");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Offline Spam Blocklist</Text>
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
            <Text style={styles.badge}>Score {item.spamScore}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090d16", padding: 20, gap: 12 },
  title: { color: "#fff", fontSize: 20, fontWeight: "700" },
  button: { backgroundColor: "#38bdf8", borderRadius: 12, padding: 14, alignItems: "center" },
  buttonText: { color: "#090d16", fontWeight: "700" },
  status: { color: "#94a3b8", fontSize: 13 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#0f172a",
    padding: 12,
    borderRadius: 10,
    marginBottom: 8
  },
  phone: { color: "#f8fafc", fontWeight: "600" },
  badge: { color: "#fb7185", fontWeight: "600" }
});

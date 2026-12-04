import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import type { LookupResponse } from "@truthcall/shared";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

export default function LookupScreen() {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleLookup() {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/v1/lookup/${encodeURIComponent(phone.trim())}?country=US`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Lookup failed");
      setResult(data as LookupResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
      setResult(null);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Caller ID Lookup</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="+1 415 555 2671"
        placeholderTextColor="#64748b"
        keyboardType="phone-pad"
      />
      <Pressable style={styles.button} onPress={handleLookup}>
        <Text style={styles.buttonText}>Check Number</Text>
      </Pressable>

      {error && <Text style={styles.error}>{error}</Text>}

      {result && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {result.unlisted ? "Unlisted Number" : result.displayName ?? "Unknown Caller"}
          </Text>
          <Text style={styles.cardSub}>{result.e164}</Text>
          <Text style={styles.score}>Spam Score: {result.spamScore}/100 ({result.reportCount} reports)</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090d16", padding: 20, gap: 12 },
  title: { color: "#fff", fontSize: 22, fontWeight: "700" },
  input: {
    backgroundColor: "#0f172a",
    color: "#fff",
    borderColor: "#334155",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14
  },
  button: { backgroundColor: "#38bdf8", borderRadius: 12, padding: 14, alignItems: "center" },
  buttonText: { color: "#090d16", fontWeight: "700" },
  error: { color: "#fb7185" },
  card: { backgroundColor: "#0f172a", borderRadius: 12, padding: 16, gap: 4, marginTop: 8 },
  cardTitle: { color: "#fff", fontSize: 18, fontWeight: "600" },
  cardSub: { color: "#94a3b8" },
  score: { color: "#38bdf8", marginTop: 6, fontWeight: "600" }
});

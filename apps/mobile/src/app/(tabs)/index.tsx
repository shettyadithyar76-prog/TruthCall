import { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import type { LookupResponse } from "@truthcall/shared";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";

export default function LookupScreen() {
  const [country, setCountry] = useState<"IN" | "US">("IN");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runLookup(target: string, code: "IN" | "US") {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `${API_URL}/v1/lookup/${encodeURIComponent(target.trim())}?country=${code}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Lookup failed");
      setResult(data as LookupResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const isHighSpam = (result?.spamScore ?? 0) >= 70;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>OPEN-SOURCE CALLER ID</Text>
      <Text style={styles.title}>Know who is calling before you pick up.</Text>
      <Text style={styles.subtitle}>
        Opt-in verified caller names and community spam protection. Zero contact-book scraping.
      </Text>

      <View style={styles.searchBox}>
        <View style={styles.countryRow}>
          {(["IN", "US"] as const).map((c) => (
            <Pressable
              key={c}
              onPress={() => setCountry(c)}
              style={[styles.countryBtn, country === c && styles.countryBtnActive]}
            >
              <Text style={[styles.countryText, country === c && styles.countryTextActive]}>
                {c === "IN" ? "IN (+91)" : "US (+1)"}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder={country === "IN" ? "8087865808" : "+1 415 858 6273"}
          placeholderTextColor="#7b7c82"
          keyboardType="phone-pad"
        />

        <Pressable
          style={styles.primaryBtn}
          onPress={() => runLookup(phone, country)}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>{loading ? "Searching..." : "Search a number"}</Text>
        </Pressable>
      </View>

      <View style={styles.sampleRow}>
        <Pressable
          style={styles.sampleBtn}
          onPress={() => {
            setCountry("US");
            setPhone("+1 415 858 6273");
            void runLookup("+1 415 858 6273", "US");
          }}
        >
          <Text style={styles.sampleText}>+1 415 858 6273</Text>
        </Pressable>
        <Pressable
          style={styles.sampleBtn}
          onPress={() => {
            setCountry("US");
            setPhone("+1 800 555 0199");
            void runLookup("+1 800 555 0199", "US");
          }}
        >
          <Text style={styles.sampleText}>+1 800 555 0199</Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {result && (
        <View style={[styles.card, isHighSpam && styles.cardSpamGlow]}>
          <View style={styles.cardHeader}>
            <Text style={styles.meta}>
              {result.country ?? "INTL"} · {result.e164}
            </Text>
            <View style={[styles.badge, isHighSpam ? styles.badgeSpam : styles.badgeSafe]}>
              <Text style={styles.badgeText}>
                {isHighSpam ? "Scam" : result.isVerified ? "Verified" : "Safe"} · {result.spamScore}/100
              </Text>
            </View>
          </View>

          <Text style={styles.callerName}>
            {result.unlisted ? "Unlisted Number" : result.displayName ?? "Unknown Caller"}
          </Text>

          {(result.carrier || result.lineType) && (
            <View style={styles.tagRow}>
              {result.carrier && (
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{result.carrier}</Text>
                </View>
              )}
              {result.lineType && (
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{result.lineType}</Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.meterTrack}>
            <View
              style={[
                styles.meterFill,
                {
                  width: `${Math.max(4, result.spamScore)}%`,
                  backgroundColor: isHighSpam ? "#c8303a" : "#22c55e"
                }
              ]}
            />
          </View>
          <Text style={styles.reportCount}>{result.reportCount} community reports</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a0c" },
  content: { padding: 24, gap: 16 },
  kicker: { color: "#d6d6d5", fontSize: 11, letterSpacing: 1.4, fontWeight: "500" },
  title: { color: "#faf8f9", fontSize: 32, lineHeight: 36, fontWeight: "500" },
  subtitle: { color: "#e5e5e4", fontSize: 15, lineHeight: 22 },
  searchBox: {
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 16,
    gap: 12
  },
  countryRow: { flexDirection: "row", gap: 8 },
  countryBtn: {
    flex: 1,
    backgroundColor: "#0a0a0c",
    borderColor: "#222325",
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center"
  },
  countryBtnActive: { backgroundColor: "#16161a", borderColor: "#faf8f9" },
  countryText: { color: "#d6d6d5", fontSize: 13, fontWeight: "500" },
  countryTextActive: { color: "#faf8f9" },
  input: {
    backgroundColor: "#0a0a0c",
    color: "#faf8f9",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 14,
    fontSize: 16,
    fontVariant: ["tabular-nums"]
  },
  primaryBtn: {
    backgroundColor: "#16161a",
    borderColor: "#222325",
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center"
  },
  primaryBtnText: { color: "#fcfcfd", fontSize: 15, fontWeight: "500" },
  sampleRow: { flexDirection: "row", gap: 8 },
  sampleBtn: {
    flex: 1,
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center"
  },
  sampleText: { color: "#d6d6d5", fontSize: 12, fontVariant: ["tabular-nums"] },
  errorBox: {
    backgroundColor: "#121315",
    borderColor: "#c8303a",
    borderWidth: 1,
    padding: 12
  },
  errorText: { color: "#faf8f9", fontSize: 13 },
  card: {
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 20,
    gap: 12
  },
  cardSpamGlow: { borderColor: "#c8303a" },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  meta: { color: "#d6d6d5", fontSize: 12, fontVariant: ["tabular-nums"] },
  badge: { paddingHorizontal: 8, paddingVertical: 4 },
  badgeSafe: { backgroundColor: "#16161a", borderColor: "#222325", borderWidth: 1 },
  badgeSpam: { backgroundColor: "#c8303a" },
  badgeText: { color: "#faf8f9", fontSize: 11, fontWeight: "500", fontVariant: ["tabular-nums"] },
  callerName: { color: "#faf8f9", fontSize: 24, fontWeight: "500" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    backgroundColor: "#16161a",
    borderColor: "#222325",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  tagText: { color: "#e5e5e4", fontSize: 12 },
  meterTrack: { height: 4, backgroundColor: "#222325", width: "100%" },
  meterFill: { height: 4 },
  reportCount: { color: "#d6d6d5", fontSize: 12, fontVariant: ["tabular-nums"] }
});

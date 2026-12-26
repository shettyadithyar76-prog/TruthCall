import { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { normalizePhoneNumber, type LookupResponse } from "@truthcall/shared";
import {
  isDeviceHistorySupported,
  readRecentCalls,
  requestCallLogPermission,
  type DeviceCallEntry
} from "../../services/deviceHistory";
import { listOfflineSpam, upsertOfflineSpamBatch } from "../../services/offlineDb";
import { useTheme } from "../../theme";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";

export default function LookupScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const [country, setCountry] = useState<"IN" | "US">("IN");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recentCalls, setRecentCalls] = useState<DeviceCallEntry[]>([]);
  const [callMatches, setCallMatches] = useState<Record<string, { name: string | null; spamScore: number }>>({});
  const [callsLoading, setCallsLoading] = useState(false);
  const [callsStatus, setCallsStatus] = useState<string | null>(null);

  async function loadRecentCalls() {
    setCallsStatus(null);
    if (!isDeviceHistorySupported()) {
      setCallsStatus("Call log reading requires the Android TruthCall APK.");
      return;
    }
    const granted = await requestCallLogPermission();
    if (!granted) {
      setCallsStatus("Call log permission denied.");
      return;
    }
    setCallsLoading(true);
    try {
      const calls = await readRecentCalls(30);
      setRecentCalls(calls);

      const offline = await listOfflineSpam();
      const map: Record<string, { name: string | null; spamScore: number }> = {};
      const offlineSet = new Map(offline.map((o) => [o.phoneE164, o.spamScore]));
      const unknowns: string[] = [];

      for (const c of calls) {
        const normalized = normalizePhoneNumber(c.number, country)?.e164;
        const matchedScore =
          offlineSet.get(c.number) ??
          (normalized ? offlineSet.get(normalized) : undefined);
        if (matchedScore !== undefined) {
          map[c.number] = { name: c.cachedName, spamScore: matchedScore };
        } else if (!unknowns.includes(c.number)) {
          unknowns.push(c.number);
        }
      }

      if (unknowns.length > 0) {
        try {
          const res = await fetch(`${API_URL}/v1/lookup/batch`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ numbers: unknowns.slice(0, 50), country })
          });
          if (res.ok) {
            const data = (await res.json()) as { results?: Record<string, LookupResponse> };
            for (const [e164, info] of Object.entries(data.results ?? {})) {
              map[e164] = { name: info.displayName, spamScore: info.spamScore };
            }
            for (const c of calls) {
              if (!map[c.number]) {
                const matched = Object.values(data.results ?? {}).find((r) =>
                  r.e164.endsWith(c.number.replace(/\D/g, "").slice(-10))
                );
                if (matched) {
                  map[c.number] = { name: matched.displayName, spamScore: matched.spamScore };
                }
              }
            }
          }
        } catch {
          // Offline-only fallback
        }
      }

      setCallMatches(map);
      if (calls.length === 0) setCallsStatus("No recent calls found.");
    } catch {
      setCallsStatus("Could not read recent calls.");
    } finally {
      setCallsLoading(false);
    }
  }

  async function blockCallNumber(num: string) {
    const parsed = normalizePhoneNumber(num, country);
    const trimmed = num.trim();
    const digits = trimmed.replace(/\D/g, "");
    const canonical =
      parsed?.e164 ??
      (trimmed.startsWith("+") && digits.length >= 4
        ? `+${digits}`
        : digits || trimmed);
    if (!canonical) return;
    await upsertOfflineSpamBatch([{ phoneE164: canonical, spamScore: 100, topCategory: "scam" }]);
    setCallMatches((prev) => ({
      ...prev,
      [num]: { name: prev[num]?.name ?? null, spamScore: 100 },
      ...(canonical !== num
        ? { [canonical]: { name: prev[canonical]?.name ?? prev[num]?.name ?? null, spamScore: 100 } }
        : {})
    }));
  }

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
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.kicker, { color: theme.textMuted }]}>OPEN-SOURCE CALLER ID</Text>
      <Text style={[styles.title, { color: theme.text }]}>
        Know who is calling before you pick up.
      </Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Opt-in verified caller names and community spam protection. Zero contact-book scraping.
      </Text>

      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: theme.cardRadius
          }
        ]}
      >
        <View style={styles.countryRow}>
          {(["IN", "US"] as const).map((c) => {
            const active = country === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCountry(c)}
                style={[
                  styles.countryBtn,
                  {
                    backgroundColor: active
                      ? theme.mode === "light"
                        ? theme.accent
                        : theme.surfaceCard
                      : theme.bg,
                    borderColor: active
                      ? theme.mode === "light"
                        ? theme.accent
                        : theme.text
                      : theme.border,
                    borderRadius: theme.controlRadius
                  }
                ]}
              >
                <Text
                  style={[
                    styles.countryText,
                    {
                      color: active
                        ? theme.mode === "light"
                          ? theme.accentText
                          : theme.text
                        : theme.textMuted
                    }
                  ]}
                >
                  {c === "IN" ? "IN (+91)" : "US (+1)"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.bg,
              color: theme.text,
              borderColor: theme.border,
              borderRadius: theme.controlRadius
            }
          ]}
          value={phone}
          onChangeText={setPhone}
          placeholder={country === "IN" ? "8087865808" : "+1 415 858 6273"}
          placeholderTextColor={theme.textMuted}
          keyboardType="phone-pad"
        />

        <Pressable
          style={[
            styles.primaryBtn,
            {
              backgroundColor: theme.accent,
              borderColor: theme.mode === "light" ? theme.accent : theme.border,
              borderRadius: theme.controlRadius
            }
          ]}
          onPress={() => runLookup(phone, country)}
          disabled={loading}
        >
          <Text style={[styles.primaryBtnText, { color: theme.accentText }]}>
            {loading ? "Searching..." : "Search a number"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.sampleRow}>
        {["+1 415 858 6273", "+1 800 555 0199"].map((sample) => (
          <Pressable
            key={sample}
            style={[
              styles.sampleBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: theme.controlRadius
              }
            ]}
            onPress={() => {
              setCountry("US");
              setPhone(sample);
              void runLookup(sample, "US");
            }}
          >
            <Text style={[styles.sampleText, { color: theme.textSecondary }]}>{sample}</Text>
          </Pressable>
        ))}
      </View>

      {error && (
        <View
          style={[
            styles.errorBox,
            {
              borderColor: theme.spam,
              borderRadius: theme.cardRadius
            }
          ]}
        >
          <Text style={[styles.errorText, { color: theme.spam }]}>{error}</Text>
        </View>
      )}

      {result && (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: isHighSpam ? theme.spam : theme.border,
              borderRadius: theme.cardRadius
            }
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              {result.country ?? "INTL"} · {result.e164}
            </Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: isHighSpam ? theme.spam : theme.safe,
                  borderRadius: theme.controlRadius
                }
              ]}
            >
              <Text style={[styles.badgeText, { color: theme.accentText }]}>
                {isHighSpam ? "Scam" : result.isVerified ? "Verified" : "Safe"} · {result.spamScore}/100
              </Text>
            </View>
          </View>

          <Text style={[styles.callerName, { color: theme.text }]}>
            {result.unlisted ? "Unlisted Number" : result.displayName ?? "Unknown Caller"}
          </Text>

          {(result.carrier || result.lineType) && (
            <View style={styles.tagRow}>
              {result.carrier && (
                <View
                  style={[
                    styles.tag,
                    {
                      backgroundColor: theme.bg,
                      borderColor: theme.border,
                      borderRadius: theme.controlRadius
                    }
                  ]}
                >
                  <Text style={[styles.tagText, { color: theme.textSecondary }]}>{result.carrier}</Text>
                </View>
              )}
              {result.lineType && (
                <View
                  style={[
                    styles.tag,
                    {
                      backgroundColor: theme.bg,
                      borderColor: theme.border,
                      borderRadius: theme.controlRadius
                    }
                  ]}
                >
                  <Text style={[styles.tagText, { color: theme.textSecondary }]}>{result.lineType}</Text>
                </View>
              )}
            </View>
          )}

          <View
            style={[
              styles.meterTrack,
              {
                backgroundColor: theme.bg,
                borderRadius: theme.controlRadius
              }
            ]}
          >
            <View
              style={[
                styles.meterFill,
                {
                  width: `${Math.max(4, result.spamScore)}%`,
                  backgroundColor: isHighSpam ? theme.spam : theme.safe,
                  borderRadius: theme.controlRadius
                }
              ]}
            />
          </View>
          <Text style={[styles.reportCount, { color: theme.textMuted }]}>
            {result.reportCount} community reports
          </Text>
        </View>
      )}

      {/* Key Metrics */}
      <View
        style={[
          styles.metricsRow,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: theme.cardRadius
          }
        ]}
      >
        {[
          { num: "0", label: "contacts" },
          { num: "30d", label: "spam decay" },
          { num: "AGPL", label: "open-source" }
        ].map((m) => (
          <View key={m.label} style={styles.metricCell}>
            <Text style={[styles.metricNum, { color: theme.text }]}>{m.num}</Text>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{m.label}</Text>
          </View>
        ))}
      </View>

      {/* Recent Calls */}
      <Text style={[styles.kicker, { color: theme.textMuted, marginTop: 6 }]}>RECENT CALLS</Text>
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: theme.cardRadius
          }
        ]}
      >
        <Pressable
          onPress={loadRecentCalls}
          disabled={callsLoading}
          style={[
            styles.countryBtn,
            {
              backgroundColor: theme.accent,
              borderColor: theme.accent,
              borderRadius: theme.controlRadius
            }
          ]}
        >
          <Text style={[styles.countryText, { color: theme.accentText }]}>
            {callsLoading ? "Scanning Calls..." : recentCalls.length > 0 ? "Refresh Recent Calls" : "Load Recent Calls"}
          </Text>
        </Pressable>
        {callsStatus && (
          <Text style={[styles.reportCount, { color: theme.textMuted }]}>{callsStatus}</Text>
        )}
        {recentCalls.slice(0, 15).map((call) => {
          const match = callMatches[call.number];
          const score = match?.spamScore ?? 0;
          const display = match?.name || call.cachedName || call.number;
          return (
            <View
              key={call.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingVertical: 8,
                borderTopWidth: 1,
                borderTopColor: theme.border,
                gap: 8
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600" }} numberOfLines={1}>
                  {display}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                  {call.number} · {call.type}
                  {score > 0 ? ` · ${score}/100` : ""}
                </Text>
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable
                  onPress={() => {
                    setPhone(call.number);
                    void runLookup(call.number, country);
                  }}
                  style={{
                    borderWidth: 1,
                    borderColor: theme.border,
                    borderRadius: theme.controlRadius,
                    paddingHorizontal: 10,
                    paddingVertical: 6
                  }}
                >
                  <Text style={{ color: theme.text, fontSize: 11, fontWeight: "600" }}>Lookup</Text>
                </Pressable>
                <Pressable
                  onPress={() => void blockCallNumber(call.number)}
                  style={{
                    borderWidth: 1,
                    borderColor: score >= 70 ? theme.spam : theme.border,
                    borderRadius: theme.controlRadius,
                    paddingHorizontal: 10,
                    paddingVertical: 6
                  }}
                >
                  <Text style={{ color: score >= 70 ? theme.spam : theme.textMuted, fontSize: 11, fontWeight: "600" }}>
                    {score >= 100 ? "Blocked" : "Block"}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>

      {/* Quick-Jump Feature Cards */}
      <Text style={[styles.kicker, { color: theme.textMuted, marginTop: 6 }]}>FEATURES</Text>
      <View style={styles.featureGrid}>
        {[
          {
            title: "Community",
            desc: "Name callers & flag spam",
            route: "/(tabs)/community" as const
          },
          {
            title: "Blocklist",
            desc: "Offline SQLite sync",
            route: "/(tabs)/blocklist" as const
          },
          {
            title: "SMS Filter",
            desc: "On-device phishing scan",
            route: "/(tabs)/sms" as const
          },
          {
            title: "Dashboard",
            desc: "Sign in, Caller ID & theme",
            route: "/(tabs)/profile" as const
          }
        ].map((f) => (
          <Pressable
            key={f.title}
            onPress={() => router.push(f.route)}
            style={[
              styles.featureCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: theme.cardRadius
              }
            ]}
          >
            <Text style={[styles.featureTitle, { color: theme.text }]}>{f.title}</Text>
            <Text style={[styles.featureDesc, { color: theme.textMuted }]}>{f.desc}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, gap: 16 },
  kicker: { fontSize: 11, letterSpacing: 1.4, fontWeight: "500" },
  title: { fontSize: 32, lineHeight: 36, fontWeight: "500" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  searchBox: {
    borderWidth: 1,
    padding: 16,
    gap: 12
  },
  countryRow: { flexDirection: "row", gap: 8 },
  countryBtn: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center"
  },
  countryText: { fontSize: 13, fontWeight: "500" },
  input: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16
  },
  primaryBtn: {
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center"
  },
  primaryBtnText: { fontSize: 15, fontWeight: "500" },
  sampleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sampleBtn: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  sampleText: { fontSize: 12, fontVariant: ["tabular-nums"] },
  errorBox: {
    borderWidth: 1,
    backgroundColor: "rgba(200, 48, 58, 0.12)",
    padding: 12
  },
  errorText: { fontSize: 13 },
  card: {
    borderWidth: 1,
    padding: 18,
    gap: 10
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  meta: { fontSize: 12, fontVariant: ["tabular-nums"] },
  badge: { paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: "500", fontVariant: ["tabular-nums"] },
  callerName: { fontSize: 22, fontWeight: "500" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  tagText: { fontSize: 12 },
  meterTrack: { height: 6, overflow: "hidden" },
  meterFill: { height: 6 },
  reportCount: { fontSize: 12 },
  metricsRow: {
    flexDirection: "row",
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8
  },
  metricCell: { flex: 1, alignItems: "center", gap: 2 },
  metricNum: { fontSize: 18, fontWeight: "600", fontVariant: ["tabular-nums"] },
  metricLabel: { fontSize: 11 },
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  featureCard: {
    width: "48%",
    borderWidth: 1,
    padding: 14,
    gap: 4
  },
  featureTitle: { fontSize: 15, fontWeight: "600" },
  featureDesc: { fontSize: 12, lineHeight: 16 }
});

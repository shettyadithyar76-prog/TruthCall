import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { SpamCategory } from "@truthcall/shared";
import { useTheme } from "../../theme";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";

interface CommunityFeedItem {
  id: string;
  kind: "named" | "spam";
  phoneE164: string;
  displayName: string | null;
  isBusiness: boolean;
  businessCategory: string | null;
  isVerified: boolean;
  category: string | null;
  comment: string | null;
  spamScore: number | null;
  reportCount: number | null;
  createdAt: string;
}

const SPAM_CATEGORIES: SpamCategory[] = [
  "scam",
  "telemarketer",
  "robocall",
  "phishing",
  "harassment"
];

export default function CommunityScreen() {
  const { theme } = useTheme();
  const [mode, setMode] = useState<"name" | "spam">("name");
  const [country, setCountry] = useState<"IN" | "US">("IN");
  const [phone, setPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessCategory, setBusinessCategory] = useState("");
  const [category, setCategory] = useState<SpamCategory>("scam");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const [filter, setFilter] = useState<"all" | "named" | "spam">("all");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<CommunityFeedItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);

  async function loadFeed(activeFilter = filter, q = search) {
    setLoadingFeed(true);
    try {
      const params = new URLSearchParams({ filter: activeFilter, limit: "30" });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`${API_URL}/v1/community/feed?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load community feed");
      const data = (await res.json()) as { items?: CommunityFeedItem[] };
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoadingFeed(false);
    }
  }

  useEffect(() => {
    void loadFeed("all", "");
  }, []);

  async function handleSubmit() {
    if (!phone.trim()) return;
    setStatus(null);
    setSubmitting(true);
    try {
      const token = await SecureStore.getItemAsync("truthcall_token").catch(() => null);
      if (!token) {
        setStatus("Sign in required to submit caller names or spam reports.");
        return;
      }

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      };

      if (mode === "name") {
        if (!displayName.trim()) {
          setStatus("Enter a caller name first.");
          return;
        }
        const res = await fetch(`${API_URL}/v1/profiles/suggest`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            phone: phone.trim(),
            defaultCountry: country,
            displayName: displayName.trim(),
            isBusiness,
            businessCategory: isBusiness ? businessCategory.trim() || undefined : undefined
          })
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Failed to save caller name");
        setDisplayName("");
        setBusinessCategory("");
        setStatus("Caller name added to the community directory.");
      } else {
        const res = await fetch(`${API_URL}/v1/reports`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            phone: phone.trim(),
            defaultCountry: country,
            category,
            comment: comment.trim() || undefined
          })
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Failed to submit spam report");
        setComment("");
        setStatus("Spam report submitted to community feed.");
      }

      void loadFeed(filter, search);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.kicker, { color: theme.textMuted }]}>COMMUNITY DIRECTORY</Text>
      <Text style={[styles.title, { color: theme.text }]}>Name callers & flag spam</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Help others identify unknown numbers and stop active scam campaigns.
      </Text>

      {/* Tabbed Contribute Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: theme.cardRadius
          }
        ]}
      >
        <View style={styles.tabRow}>
          {[
            { id: "name" as const, label: "Name a Number" },
            { id: "spam" as const, label: "Report Spam" }
          ].map((tab) => {
            const active = mode === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  setMode(tab.id);
                  setStatus(null);
                }}
                style={[
                  styles.tabBtn,
                  {
                    backgroundColor: active
                      ? tab.id === "spam"
                        ? theme.spam
                        : theme.accent
                      : theme.bg,
                    borderColor: active
                      ? tab.id === "spam"
                        ? theme.spam
                        : theme.accent
                      : theme.border,
                    borderRadius: theme.controlRadius
                  }
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? theme.accentText : theme.textSecondary }
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.tabRow}>
          {(["IN", "US"] as const).map((c) => {
            const active = country === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCountry(c)}
                style={[
                  styles.countryBtn,
                  {
                    backgroundColor: active ? theme.surfaceCard : theme.bg,
                    borderColor: active ? theme.accent : theme.border,
                    borderRadius: theme.controlRadius
                  }
                ]}
              >
                <Text
                  style={[
                    styles.countryText,
                    { color: active ? theme.text : theme.textMuted }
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
          placeholder={country === "IN" ? "+91 98765 43210" : "+1 415 858 6273"}
          placeholderTextColor={theme.textMuted}
          keyboardType="phone-pad"
        />

        {mode === "name" ? (
          <>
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
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Caller or business name"
              placeholderTextColor={theme.textMuted}
            />
            <View style={styles.tabRow}>
              {[
                { val: false, label: "Personal" },
                { val: true, label: "Business" }
              ].map((opt) => {
                const active = isBusiness === opt.val;
                return (
                  <Pressable
                    key={opt.label}
                    onPress={() => setIsBusiness(opt.val)}
                    style={[
                      styles.countryBtn,
                      {
                        backgroundColor: active ? theme.surfaceCard : theme.bg,
                        borderColor: active ? theme.accent : theme.border,
                        borderRadius: theme.controlRadius
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.countryText,
                        { color: active ? theme.text : theme.textMuted }
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {isBusiness && (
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
                value={businessCategory}
                onChangeText={setBusinessCategory}
                placeholder="Category (e.g. Delivery, Clinic)"
                placeholderTextColor={theme.textMuted}
              />
            )}
          </>
        ) : (
          <>
            <View style={styles.chipRow}>
              {SPAM_CATEGORIES.map((c) => {
                const active = category === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.spam : theme.bg,
                        borderColor: active ? theme.spam : theme.border,
                        borderRadius: theme.controlRadius
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#ffffff" : theme.textSecondary }
                      ]}
                    >
                      {c}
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
              value={comment}
              onChangeText={setComment}
              placeholder="Optional note (e.g. Fake bank KYC)"
              placeholderTextColor={theme.textMuted}
            />
          </>
        )}

        <Pressable
          style={[
            styles.submitBtn,
            {
              backgroundColor: mode === "spam" ? theme.spam : theme.accent,
              borderRadius: theme.controlRadius
            }
          ]}
          onPress={() => void handleSubmit()}
          disabled={submitting}
        >
          <Text style={[styles.submitText, { color: theme.accentText }]}>
            {submitting
              ? "Submitting..."
              : mode === "name"
              ? "Submit Caller Name"
              : "Submit Spam Report"}
          </Text>
        </Pressable>

        {status && <Text style={[styles.status, { color: theme.textSecondary }]}>{status}</Text>}
      </View>

      {/* Filterable Feed */}
      <View style={styles.feedHeader}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>LIVE COMMUNITY FEED</Text>
        <Pressable onPress={() => void loadFeed(filter, search)}>
          <Text style={[styles.refreshText, { color: theme.accent }]}>
            {loadingFeed ? "Loading..." : "Refresh"}
          </Text>
        </Pressable>
      </View>

      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.surface,
            color: theme.text,
            borderColor: theme.border,
            borderRadius: theme.controlRadius
          }
        ]}
        value={search}
        onChangeText={(v) => {
          setSearch(v);
          void loadFeed(filter, v);
        }}
        placeholder="Filter by phone, name, or spam category..."
        placeholderTextColor={theme.textMuted}
      />

      <View style={styles.tabRow}>
        {(["all", "named", "spam"] as const).map((f) => {
          const active = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => {
                setFilter(f);
                void loadFeed(f, search);
              }}
              style={[
                styles.countryBtn,
                {
                  backgroundColor: active ? theme.accent : theme.surface,
                  borderColor: active ? theme.accent : theme.border,
                  borderRadius: theme.controlRadius
                }
              ]}
            >
              <Text
                style={[
                  styles.countryText,
                  { color: active ? theme.accentText : theme.textSecondary }
                ]}
              >
                {f === "all" ? "All" : f === "named" ? "Named" : "Spam"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {items.length === 0 ? (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.cardRadius
            }
          ]}
        >
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            No community entries match yet. Tag a caller or report a scammer above.
          </Text>
        </View>
      ) : (
        items.map((item) => {
          const isSpam = item.kind === "spam";
          return (
            <View
              key={item.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: isSpam ? theme.spam : theme.border,
                  borderRadius: theme.cardRadius
                }
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.phone, { color: theme.text }]}>{item.phoneE164}</Text>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: isSpam ? theme.spam : theme.safe,
                      borderRadius: theme.controlRadius
                    }
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {isSpam
                      ? `${item.category ?? "spam"} · ${item.spamScore ?? 0}/100`
                      : item.isVerified
                      ? "Verified"
                      : "Named"}
                  </Text>
                </View>
              </View>
              <Text style={[styles.itemTitle, { color: theme.text }]}>
                {isSpam
                  ? item.comment || `${item.reportCount ?? 1} community reports`
                  : item.displayName}
              </Text>
              {!isSpam && item.isBusiness && (
                <Text style={[styles.meta, { color: theme.textMuted }]}>
                  Business{item.businessCategory ? ` · ${item.businessCategory}` : ""}
                </Text>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, gap: 14, paddingBottom: 40 },
  kicker: { fontSize: 11, letterSpacing: 1.4, fontWeight: "500" },
  title: { fontSize: 28, lineHeight: 32, fontWeight: "500" },
  subtitle: { fontSize: 14, lineHeight: 20 },
  card: { borderWidth: 1, padding: 16, gap: 10 },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { flex: 1, borderWidth: 1, paddingVertical: 10, alignItems: "center" },
  tabText: { fontSize: 13, fontWeight: "500" },
  countryBtn: { flex: 1, borderWidth: 1, paddingVertical: 8, alignItems: "center" },
  countryText: { fontSize: 12, fontWeight: "500" },
  input: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 12, fontWeight: "500" },
  submitBtn: { paddingVertical: 13, alignItems: "center" },
  submitText: { fontSize: 14, fontWeight: "500" },
  status: { fontSize: 13 },
  feedHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  sectionLabel: { fontSize: 11, letterSpacing: 1.2, fontWeight: "500" },
  refreshText: { fontSize: 12, fontWeight: "500" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  phone: { fontSize: 15, fontWeight: "500", fontVariant: ["tabular-nums"] },
  badge: { paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: "#fcfcfd", fontSize: 11, fontWeight: "500" },
  itemTitle: { fontSize: 16, fontWeight: "500" },
  meta: { fontSize: 12 }
});

import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { analyzeSmsSpam, type SmsAnalysisResult } from "@truthcall/shared";
import {
  isDeviceHistorySupported,
  readRecentSms,
  requestSmsPermissions,
  type DeviceSmsEntry
} from "../../services/deviceHistory";
import {
  addSmsRule,
  listSmsRules,
  matchesSmsSpamRule,
  type SmsFilterRule
} from "../../services/offlineDb";
import { useTheme } from "../../theme";

export default function SmsFilterScreen() {
  const { theme } = useTheme();
  const [pattern, setPattern] = useState("");
  const [rules, setRules] = useState<SmsFilterRule[]>([]);
  const [sampleSms, setSampleSms] = useState("");
  const [scanResult, setScanResult] = useState<SmsAnalysisResult | null>(null);
  const [inbox, setInbox] = useState<(DeviceSmsEntry & { analysis: SmsAnalysisResult; ruleMatch: boolean })[]>([]);
  const [inboxFilter, setInboxFilter] = useState<"all" | "flagged">("all");
  const [inboxStatus, setInboxStatus] = useState<string | null>(null);
  const [scanningInbox, setScanningInbox] = useState(false);

  useEffect(() => {
    void listSmsRules().then(setRules);
  }, []);

  async function handleScanInbox() {
    setInboxStatus(null);
    if (!isDeviceHistorySupported()) {
      setInboxStatus("SMS inbox scanning requires the Android TruthCall APK.");
      return;
    }
    const granted = await requestSmsPermissions();
    if (!granted) {
      setInboxStatus("SMS permission denied.");
      return;
    }
    setScanningInbox(true);
    try {
      const messages = await readRecentSms(30);
      const currentRules = await listSmsRules();
      const scored = messages.map((msg) => ({
        ...msg,
        analysis: analyzeSmsSpam(msg.body),
        ruleMatch: matchesSmsSpamRule(msg.body, currentRules)
      }));
      setInbox(scored);
      if (scored.length === 0) setInboxStatus("No SMS messages found.");
    } catch {
      setInboxStatus("Failed to read SMS inbox.");
    } finally {
      setScanningInbox(false);
    }
  }

  async function handleBlockSender(sender: string) {
    if (!sender.trim()) return;
    await addSmsRule(sender.trim(), false);
    setRules(await listSmsRules());
    setInboxStatus(`Blocked sender pattern "${sender.trim()}" locally.`);
  }

  const visibleInbox =
    inboxFilter === "flagged"
      ? inbox.filter((m) => m.analysis.riskScore >= 25 || m.ruleMatch)
      : inbox;

  async function handleAdd() {
    if (!pattern.trim()) return;
    await addSmsRule(pattern.trim(), false);
    setPattern("");
    setRules(await listSmsRules());
  }

  function handleScan() {
    if (!sampleSms.trim()) return;
    setScanResult(analyzeSmsSpam(sampleSms));
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ gap: 14, paddingBottom: 32 }}
    >
      <Text style={[styles.title, { color: theme.text }]}>On-Device SMS Filter</Text>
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
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>SCAN MESSAGE</Text>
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
          value={sampleSms}
          onChangeText={setSampleSms}
          placeholder="Paste SMS text to scan for phishing..."
          placeholderTextColor={theme.textMuted}
        />
        <Pressable
          style={[
            styles.button,
            {
              backgroundColor: theme.accent,
              borderColor: theme.mode === "light" ? theme.accent : theme.border,
              borderRadius: theme.controlRadius
            }
          ]}
          onPress={handleScan}
        >
          <Text style={[styles.buttonText, { color: theme.accentText }]}>Analyze SMS</Text>
        </Pressable>
        {scanResult && (
          <View
            style={[
              styles.resultBox,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border,
                borderRadius: theme.cardRadius
              }
            ]}
          >
            <Text style={[styles.resultTitle, { color: theme.text }]}>
              Verdict: {scanResult.verdict.toUpperCase()} · {scanResult.riskScore}/100
            </Text>
            {scanResult.matchedSignals.length > 0 && (
              <Text style={[styles.resultMeta, { color: theme.textSecondary }]}>
                {scanResult.matchedSignals.join(" · ")}
              </Text>
            )}
          </View>
        )}
      </View>

      <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>KEYWORD RULES</Text>
      <View style={styles.row}>
        <TextInput
          style={[
            styles.flexInput,
            {
              backgroundColor: theme.surface,
              color: theme.text,
              borderColor: theme.border,
              borderRadius: theme.controlRadius
            }
          ]}
          value={pattern}
          onChangeText={setPattern}
          placeholder="Keyword (e.g. urgent prize)"
          placeholderTextColor={theme.textMuted}
        />
        <Pressable
          style={[
            styles.addButton,
            {
              backgroundColor: theme.accent,
              borderColor: theme.mode === "light" ? theme.accent : theme.border,
              borderRadius: theme.controlRadius
            }
          ]}
          onPress={handleAdd}
        >
          <Text style={[styles.buttonText, { color: theme.accentText }]}>Add</Text>
        </Pressable>
      </View>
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
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>RECENT INBOX (100% LOCAL)</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {(["all", "flagged"] as const).map((f) => {
              const active = inboxFilter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setInboxFilter(f)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: theme.controlRadius,
                    borderWidth: 1,
                    borderColor: active ? theme.accent : theme.border,
                    backgroundColor: active ? theme.accent : theme.bg
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "600", color: active ? theme.accentText : theme.textMuted }}>
                    {f === "all" ? "All" : "Flagged"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Pressable
          disabled={scanningInbox}
          onPress={handleScanInbox}
          style={[
            styles.button,
            {
              backgroundColor: theme.accent,
              borderColor: theme.accent,
              borderRadius: theme.controlRadius
            }
          ]}
        >
          <Text style={[styles.buttonText, { color: theme.accentText }]}>
            {scanningInbox ? "Scanning Inbox..." : "Scan Recent SMS Inbox"}
          </Text>
        </Pressable>
        {inboxStatus && <Text style={[styles.resultMeta, { color: theme.textMuted }]}>{inboxStatus}</Text>}
        {visibleInbox.slice(0, 15).map((msg) => {
          const flagged = msg.analysis.riskScore >= 60 || msg.ruleMatch;
          return (
            <View
              key={msg.id}
              style={{
                borderTopWidth: 1,
                borderTopColor: theme.border,
                paddingTop: 8,
                gap: 4
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: "600" }}>{msg.address}</Text>
                <Text style={{ color: flagged ? theme.spam : theme.safe, fontSize: 11, fontWeight: "700" }}>
                  {msg.ruleMatch ? "RULE MATCH" : `${msg.analysis.verdict.toUpperCase()} · ${msg.analysis.riskScore}/100`}
                </Text>
              </View>
              <Text style={{ color: theme.textSecondary, fontSize: 12 }} numberOfLines={2}>
                {msg.body}
              </Text>
              <Pressable
                onPress={() => void handleBlockSender(msg.address)}
                style={{ alignSelf: "flex-start", paddingVertical: 2 }}
              >
                <Text style={{ color: theme.spam, fontSize: 11, fontWeight: "600" }}>Block Sender</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View>
        {rules.map((item) => (
          <View
            key={String(item.id)}
            style={[
              styles.ruleCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: theme.cardRadius
              }
            ]}
          >
            <Text style={[styles.ruleText, { color: theme.text }]}>{item.pattern}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 14 },
  title: { fontSize: 24, fontWeight: "500" },
  sectionLabel: { fontSize: 11, letterSpacing: 1.2, fontWeight: "500" },
  card: {
    borderWidth: 1,
    padding: 16,
    gap: 10
  },
  row: { flexDirection: "row", gap: 8 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14
  },
  flexInput: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14
  },
  button: {
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center"
  },
  addButton: {
    borderWidth: 1,
    paddingHorizontal: 18,
    justifyContent: "center"
  },
  buttonText: { fontSize: 14, fontWeight: "500" },
  resultBox: {
    borderWidth: 1,
    padding: 12,
    gap: 4
  },
  resultTitle: { fontSize: 13, fontWeight: "500" },
  resultMeta: { fontSize: 12 },
  ruleCard: {
    borderWidth: 1,
    padding: 12,
    marginBottom: 8
  },
  ruleText: { fontSize: 14 }
});

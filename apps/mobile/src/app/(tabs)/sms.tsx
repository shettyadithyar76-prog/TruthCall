import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, StyleSheet } from "react-native";
import { analyzeSmsSpam, type SmsAnalysisResult } from "@truthcall/shared";
import { addSmsRule, listSmsRules, type SmsFilterRule } from "../../services/offlineDb";
import { useTheme } from "../../theme";

export default function SmsFilterScreen() {
  const { theme } = useTheme();
  const [pattern, setPattern] = useState("");
  const [rules, setRules] = useState<SmsFilterRule[]>([]);
  const [sampleSms, setSampleSms] = useState("");
  const [scanResult, setScanResult] = useState<SmsAnalysisResult | null>(null);

  useEffect(() => {
    void listSmsRules().then(setRules);
  }, []);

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
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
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
      <FlatList
        data={rules}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <View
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
        )}
      />
    </View>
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

import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, StyleSheet } from "react-native";
import { analyzeSmsSpam, type SmsAnalysisResult } from "@truthcall/shared";
import { addSmsRule, listSmsRules, type SmsFilterRule } from "../../services/offlineDb";

export default function SmsFilterScreen() {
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
    <View style={styles.container}>
      <Text style={styles.title}>On-Device SMS Filter</Text>
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>SCAN MESSAGE</Text>
        <TextInput
          style={styles.input}
          value={sampleSms}
          onChangeText={setSampleSms}
          placeholder="Paste SMS text to scan for phishing..."
          placeholderTextColor="#7b7c82"
        />
        <Pressable style={styles.button} onPress={handleScan}>
          <Text style={styles.buttonText}>Analyze SMS</Text>
        </Pressable>
        {scanResult && (
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>
              Verdict: {scanResult.verdict.toUpperCase()} · {scanResult.riskScore}/100
            </Text>
            {scanResult.matchedSignals.length > 0 && (
              <Text style={styles.resultMeta}>{scanResult.matchedSignals.join(" · ")}</Text>
            )}
          </View>
        )}
      </View>

      <Text style={styles.sectionLabel}>KEYWORD RULES</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.flexInput}
          value={pattern}
          onChangeText={setPattern}
          placeholder="Keyword (e.g. urgent prize)"
          placeholderTextColor="#7b7c82"
        />
        <Pressable style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.buttonText}>Add</Text>
        </Pressable>
      </View>
      <FlatList
        data={rules}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <View style={styles.ruleCard}>
            <Text style={styles.ruleText}>{item.pattern}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a0c", padding: 24, gap: 14 },
  title: { color: "#faf8f9", fontSize: 24, fontWeight: "500" },
  sectionLabel: { color: "#d6d6d5", fontSize: 11, letterSpacing: 1.2, fontWeight: "500" },
  card: {
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 16,
    gap: 10
  },
  row: { flexDirection: "row", gap: 8 },
  input: {
    backgroundColor: "#0a0a0c",
    color: "#faf8f9",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 12,
    fontSize: 14
  },
  flexInput: {
    flex: 1,
    backgroundColor: "#121315",
    color: "#faf8f9",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 12,
    fontSize: 14
  },
  button: {
    backgroundColor: "#16161a",
    borderColor: "#222325",
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center"
  },
  addButton: {
    backgroundColor: "#16161a",
    borderColor: "#222325",
    borderWidth: 1,
    paddingHorizontal: 18,
    justifyContent: "center"
  },
  buttonText: { color: "#fcfcfd", fontWeight: "500", fontSize: 14 },
  resultBox: { backgroundColor: "#0a0a0c", borderColor: "#222325", borderWidth: 1, padding: 12, gap: 4 },
  resultTitle: { color: "#faf8f9", fontSize: 13, fontWeight: "500" },
  resultMeta: { color: "#d6d6d5", fontSize: 12 },
  ruleCard: {
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 14,
    marginBottom: 8
  },
  ruleText: { color: "#e5e5e4", fontSize: 14 }
});

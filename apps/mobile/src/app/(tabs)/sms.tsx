import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, StyleSheet } from "react-native";
import { addSmsRule, listSmsRules, type SmsFilterRule } from "../../services/offlineDb";

export default function SmsFilterScreen() {
  const [pattern, setPattern] = useState("");
  const [rules, setRules] = useState<SmsFilterRule[]>([]);

  useEffect(() => {
    void listSmsRules().then(setRules);
  }, []);

  async function handleAdd() {
    if (!pattern.trim()) return;
    await addSmsRule(pattern.trim(), false);
    setPattern("");
    setRules(await listSmsRules());
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>On-Device SMS Spam Rules</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={pattern}
          onChangeText={setPattern}
          placeholder="Keyword or phrase (e.g. urgent prize)"
          placeholderTextColor="#64748b"
        />
        <Pressable style={styles.button} onPress={handleAdd}>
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
  container: { flex: 1, backgroundColor: "#090d16", padding: 20, gap: 12 },
  title: { color: "#fff", fontSize: 20, fontWeight: "700" },
  row: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: "#0f172a",
    color: "#fff",
    borderColor: "#334155",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12
  },
  button: { backgroundColor: "#38bdf8", borderRadius: 10, paddingHorizontal: 16, justifyContent: "center" },
  buttonText: { color: "#090d16", fontWeight: "700" },
  ruleCard: { backgroundColor: "#0f172a", padding: 12, borderRadius: 10, marginBottom: 8 },
  ruleText: { color: "#e2e8f0" }
});

import { View, Text, StyleSheet } from "react-native";

export default function ProfileScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Caller ID & Call Screening</Text>
      <View style={styles.card}>
        <Text style={styles.heading}>Android CallScreeningService</Text>
        <Text style={styles.body}>
          In an Expo Development Build, set TruthCall as your default Caller ID & Spam app in Android Settings to screen incoming calls offline.
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>iOS CallKit Directory</Text>
        <Text style={styles.body}>
          Enable TruthCall under Settings → Phone → Call Blocking & Identification to sync community spam blocks.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090d16", padding: 20, gap: 14 },
  title: { color: "#fff", fontSize: 20, fontWeight: "700" },
  card: { backgroundColor: "#0f172a", borderRadius: 12, padding: 16, gap: 6 },
  heading: { color: "#38bdf8", fontSize: 16, fontWeight: "600" },
  body: { color: "#cbd5e1", lineHeight: 20 }
});

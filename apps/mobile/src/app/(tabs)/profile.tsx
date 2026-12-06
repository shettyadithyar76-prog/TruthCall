import { View, Text, StyleSheet } from "react-native";

export default function ProfileScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Caller ID & Screening</Text>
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
  container: { flex: 1, backgroundColor: "#0a0a0c", padding: 24, gap: 14 },
  title: { color: "#faf8f9", fontSize: 24, fontWeight: "500" },
  card: {
    backgroundColor: "#121315",
    borderColor: "#222325",
    borderWidth: 1,
    padding: 18,
    gap: 8
  },
  heading: { color: "#faf8f9", fontSize: 16, fontWeight: "500" },
  body: { color: "#e5e5e4", fontSize: 14, lineHeight: 20 }
});

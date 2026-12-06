import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTheme } from "../../theme";

export default function ProfileScreen() {
  const { theme, mode, setMode } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.title, { color: theme.text }]}>Caller ID & Screening</Text>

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
        <Text style={[styles.heading, { color: theme.text }]}>Appearance</Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          Switch between the Light editorial theme and Dark terminal theme.
        </Text>
        <View style={styles.toggleRow}>
          {(["light", "dark"] as const).map((item) => {
            const active = mode === item;
            return (
              <Pressable
                key={item}
                onPress={() => setMode(item)}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor: active ? theme.accent : theme.surfaceCard,
                    borderColor: active ? theme.accent : theme.border,
                    borderRadius: theme.controlRadius
                  }
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    { color: active ? theme.accentText : theme.textSecondary }
                  ]}
                >
                  {item === "light" ? "Light" : "Dark"}
                </Text>
              </Pressable>
            );
          })}
        </View>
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
        <Text style={[styles.heading, { color: theme.text }]}>Android CallScreeningService</Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          In an Expo Development Build, set TruthCall as your default Caller ID & Spam app in Android Settings to screen incoming calls offline.
        </Text>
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
        <Text style={[styles.heading, { color: theme.text }]}>iOS CallKit Directory</Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          Enable TruthCall under Settings → Phone → Call Blocking & Identification to sync community spam blocks.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 14 },
  title: { fontSize: 24, fontWeight: "500" },
  card: {
    borderWidth: 1,
    padding: 18,
    gap: 10
  },
  heading: { fontSize: 16, fontWeight: "500" },
  body: { fontSize: 14, lineHeight: 20 },
  toggleRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center"
  },
  toggleText: { fontSize: 14, fontWeight: "500" }
});

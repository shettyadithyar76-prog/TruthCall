import { useRef } from "react";
import { View, TextInput, StyleSheet } from "react-native";
import type { MobileThemeTokens } from "../theme";

interface OtpInputProps {
  value: string;
  onChange: (code: string) => void;
  onComplete: (code: string) => void;
  theme: MobileThemeTokens;
  disabled?: boolean;
}

export function OtpInput({ value, onChange, onComplete, theme, disabled }: OtpInputProps) {
  const refs = useRef<(TextInput | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  function updateAt(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = digits.map((d, i) => (i === index ? "" : d)).join("");
      onChange(next);
      return;
    }

    // Handle paste of multiple digits
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6);
      onChange(pasted);
      const focusIdx = Math.min(5, pasted.length - 1);
      refs.current[focusIdx]?.focus();
      if (pasted.length === 6) {
        onComplete(pasted);
      }
      return;
    }

    const nextArr = [...digits];
    nextArr[index] = cleaned;
    const next = nextArr.join("");
    onChange(next);

    if (index < 5) {
      refs.current[index + 1]?.focus();
    }
    if (next.length === 6 && /^\d{6}$/.test(next)) {
      onComplete(next);
    }
  }

  return (
    <View style={styles.row}>
      {digits.map((digit, index) => (
        <TextInput
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          editable={!disabled}
          onChangeText={(text) => updateAt(index, text)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === "Backspace" && !digit && index > 0) {
              const nextArr = [...digits];
              nextArr[index - 1] = "";
              onChange(nextArr.join(""));
              refs.current[index - 1]?.focus();
            }
          }}
          keyboardType="number-pad"
          textContentType={index === 0 ? "oneTimeCode" : "none"}
          maxLength={6}
          selectTextOnFocus
          style={[
            styles.box,
            {
              backgroundColor: theme.bg,
              color: theme.text,
              borderColor: digit ? theme.accent : theme.border,
              borderRadius: theme.mode === "light" ? 12 : 0
            }
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  box: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
    fontVariant: ["tabular-nums"]
  }
});

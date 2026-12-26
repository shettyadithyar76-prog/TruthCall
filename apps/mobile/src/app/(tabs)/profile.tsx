import { useEffect, useState } from "react";
import { Linking, View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import * as SecureStore from "expo-secure-store";
import { OtpInput } from "../../components/OtpInput";
import { useTheme } from "../../theme";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://truthcall.vercel.app/api";
const TOKEN_KEY = "truthcall_token";

interface MeResponse {
  phoneE164: string | null;
  email?: string | null;
  profile: {
    displayName: string | null;
    isBusiness: boolean;
    businessCategory: string | null;
    isVerified: boolean;
  } | null;
}

export default function ProfileScreen() {
  const { theme, mode, setMode } = useTheme();

  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);

  // Auth form state
  const [channel, setChannel] = useState<"sms" | "email">("email");
  const [country, setCountry] = useState<"IN" | "US">("IN");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"request" | "verify">("request");
  const [authBusy, setAuthBusy] = useState(false);
  const [authStatus, setAuthStatus] = useState<string | null>(null);

  // Profile edit state
  const [displayName, setDisplayName] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessCategory, setBusinessCategory] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);

  async function loadProfile(jwt: string) {
    try {
      const res = await fetch(`${API_URL}/v1/profiles/me`, {
        headers: { Authorization: `Bearer ${jwt}` }
      });
      if (!res.ok) {
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
        setToken(null);
        setMe(null);
        return;
      }
      const data = (await res.json()) as MeResponse;
      setMe(data);
      setDisplayName(data.profile?.displayName ?? "");
      setIsBusiness(Boolean(data.profile?.isBusiness));
      setBusinessCategory(data.profile?.businessCategory ?? "");
    } catch {
      setMe(null);
    }
  }

  useEffect(() => {
    SecureStore.getItemAsync(TOKEN_KEY)
      .then((saved) => {
        if (saved) {
          setToken(saved);
          void loadProfile(saved);
        }
      })
      .catch(() => {});

    async function handleIncomingUrl(url: string | null) {
      if (!url) return;
      const match = url.match(/[?&]token=([^&]+)/);
      if (match?.[1]) {
        const jwt = decodeURIComponent(match[1]);
        await SecureStore.setItemAsync(TOKEN_KEY, jwt).catch(() => {});
        setToken(jwt);
        setAuthStatus("Signed in with Google!");
        void loadProfile(jwt);
      }
    }

    void Linking.getInitialURL().then(handleIncomingUrl);
    const sub = Linking.addEventListener("url", (event) => {
      void handleIncomingUrl(event.url);
    });
    return () => sub.remove();
  }, []);

  async function handleGoogleSignIn() {
    setAuthStatus(null);
    const webBase = API_URL.replace(/\/api\/?$/, "");
    await Linking.openURL(`${webBase}/login?redirect=mobile`).catch(() => {
      setAuthStatus("Could not open browser for Google Sign-In.");
    });
  }

  async function handleRequestOtp() {
    setAuthStatus(null);
    setAuthBusy(true);
    try {
      if (channel === "sms") {
        const res = await fetch(`${API_URL}/v1/auth/otp/request`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phone.trim(), defaultCountry: country })
        });
        const data = (await res.json()) as { phoneE164?: string; error?: string };
        if (!res.ok || !data.phoneE164) throw new Error(data.error ?? "Failed to send SMS OTP");
        setPhone(data.phoneE164);
        setStep("verify");
        setAuthStatus(`OTP sent to ${data.phoneE164}.`);
      } else {
        const res = await fetch(`${API_URL}/v1/auth/otp/email/request`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            phone: phone.trim(),
            defaultCountry: country
          })
        });
        const data = (await res.json()) as { phoneE164?: string; email?: string; error?: string };
        if (!res.ok || !data.phoneE164) throw new Error(data.error ?? "Failed to send Email OTP");
        setPhone(data.phoneE164);
        setStep("verify");
        setAuthStatus(`6-digit OTP sent to ${data.email ?? email.trim()}.`);
      }
    } catch (err) {
      setAuthStatus(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleVerifyOtp(overrideCode?: string) {
    const finalCode = (overrideCode ?? code).trim();
    if (finalCode.length !== 6 || authBusy) return;
    setAuthStatus(null);
    setAuthBusy(true);
    try {
      const res = await fetch(`${API_URL}/v1/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), code: finalCode })
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) throw new Error(data.error ?? "Verification failed");
      await SecureStore.setItemAsync(TOKEN_KEY, data.token).catch(() => {});
      setToken(data.token);
      setCode("");
      setStep("request");
      setAuthStatus(null);
      await loadProfile(data.token);
    } catch (err) {
      setAuthStatus(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSaveProfile() {
    if (!token || !displayName.trim()) return;
    setProfileStatus(null);
    setSavingProfile(true);
    try {
      const res = await fetch(`${API_URL}/v1/profiles/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          isBusiness,
          businessCategory: isBusiness ? businessCategory.trim() || undefined : undefined
        })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to save profile");
      setProfileStatus("Caller ID profile updated.");
      await loadProfile(token);
    } catch (err) {
      setProfileStatus(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSignOut() {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    setToken(null);
    setMe(null);
    setProfileStatus(null);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: theme.text }]}>Caller ID & Screening</Text>

      {/* Account / Sign-In Card */}
      {!token ? (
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
          <Text style={[styles.heading, { color: theme.text }]}>Sign in to TruthCall</Text>
          <Text style={[styles.body, { color: theme.textSecondary }]}>
            Continue with Google or verify via Email OTP to claim your Caller ID and submit community reports.
          </Text>

          <Pressable
            onPress={() => void handleGoogleSignIn()}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: theme.surfaceCard,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: theme.controlRadius
              }
            ]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.text }]}>Continue with Google</Text>
          </Pressable>

          <Text style={[styles.body, { color: theme.textMuted, textAlign: "center", fontSize: 12 }]}>
            — or verify with OTP —
          </Text>

          {step === "request" ? (
            <>
              <View style={styles.toggleRow}>
                {[
                  { id: "sms" as const, label: "Phone SMS" },
                  { id: "email" as const, label: "Email OTP" }
                ].map((c) => {
                  const active = channel === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        setChannel(c.id);
                        setAuthStatus(null);
                      }}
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
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.toggleRow}>
                {(["IN", "US"] as const).map((c) => {
                  const active = country === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCountry(c)}
                      style={[
                        styles.toggleBtn,
                        {
                          backgroundColor: active ? theme.surfaceCard : theme.bg,
                          borderColor: active ? theme.accent : theme.border,
                          borderRadius: theme.controlRadius
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.toggleText,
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

              {channel === "email" && (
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
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              )}

              <Pressable
                style={[
                  styles.primaryBtn,
                  { backgroundColor: theme.accent, borderRadius: theme.controlRadius }
                ]}
                onPress={() => void handleRequestOtp()}
                disabled={authBusy}
              >
                <Text style={[styles.primaryBtnText, { color: theme.accentText }]}>
                  {authBusy
                    ? "Sending..."
                    : channel === "sms"
                    ? "Send SMS OTP"
                    : "Send Email OTP"}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[styles.body, { color: theme.textSecondary }]}>
                Enter the 6-digit code sent for {phone}.
              </Text>
              <OtpInput
                value={code}
                onChange={setCode}
                onComplete={(completed) => void handleVerifyOtp(completed)}
                theme={theme}
                disabled={authBusy}
              />
              <View style={styles.toggleRow}>
                <Pressable
                  style={[
                    styles.toggleBtn,
                    {
                      backgroundColor: theme.surfaceCard,
                      borderColor: theme.border,
                      borderRadius: theme.controlRadius
                    }
                  ]}
                  onPress={() => {
                    setStep("request");
                    setCode("");
                  }}
                >
                  <Text style={[styles.toggleText, { color: theme.textSecondary }]}>Back</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.toggleBtn,
                    {
                      backgroundColor: theme.accent,
                      borderColor: theme.accent,
                      borderRadius: theme.controlRadius
                    }
                  ]}
                  onPress={() => void handleVerifyOtp()}
                  disabled={authBusy}
                >
                  <Text style={[styles.toggleText, { color: theme.accentText }]}>
                    {authBusy ? "Verifying..." : "Verify & Sign In"}
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          {authStatus && <Text style={[styles.statusText, { color: theme.textSecondary }]}>{authStatus}</Text>}
        </View>
      ) : (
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
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.heading, { color: theme.text }]}>
                {me?.profile?.displayName || me?.phoneE164 || me?.email || "Signed In"}
              </Text>
              <Text style={[styles.statusText, { color: theme.textMuted }]}>
                {me?.phoneE164 ?? me?.email ?? phone}
              </Text>
            </View>
            <Pressable
              onPress={() => void handleSignOut()}
              style={[
                styles.smallBtn,
                {
                  backgroundColor: theme.surfaceCard,
                  borderColor: theme.border,
                  borderRadius: theme.controlRadius
                }
              ]}
            >
              <Text style={[styles.smallBtnText, { color: theme.spam }]}>Sign Out</Text>
            </Pressable>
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
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your public caller ID name"
            placeholderTextColor={theme.textMuted}
          />

          <View style={styles.toggleRow}>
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
                    styles.toggleBtn,
                    {
                      backgroundColor: active ? theme.surfaceCard : theme.bg,
                      borderColor: active ? theme.accent : theme.border,
                      borderRadius: theme.controlRadius
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleText,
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
              placeholder="Business category"
              placeholderTextColor={theme.textMuted}
            />
          )}

          <Pressable
            style={[
              styles.primaryBtn,
              { backgroundColor: theme.accent, borderRadius: theme.controlRadius }
            ]}
            onPress={() => void handleSaveProfile()}
            disabled={savingProfile}
          >
            <Text style={[styles.primaryBtnText, { color: theme.accentText }]}>
              {savingProfile ? "Saving..." : "Save Caller Profile"}
            </Text>
          </Pressable>

          {profileStatus && (
            <Text style={[styles.statusText, { color: theme.safe }]}>{profileStatus}</Text>
          )}
        </View>
      )}

      {/* Appearance */}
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
        <Text style={[styles.heading, { color: theme.text }]}>iOS CallKit Directory (Scaffolded)</Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          iOS CallKit directory blocking is not yet enabled in prebuilt binaries. The Swift Call Directory handler is scaffolded for a future Xcode extension target and App Group sync bridge.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, gap: 14, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "500" },
  card: {
    borderWidth: 1,
    padding: 18,
    gap: 10
  },
  heading: { fontSize: 16, fontWeight: "500" },
  body: { fontSize: 14, lineHeight: 20 },
  toggleRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center"
  },
  toggleText: { fontSize: 14, fontWeight: "500" },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14
  },
  primaryBtn: {
    paddingVertical: 13,
    alignItems: "center"
  },
  primaryBtnText: { fontSize: 14, fontWeight: "500" },
  statusText: { fontSize: 13 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  smallBtn: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  smallBtnText: { fontSize: 12, fontWeight: "500" }
});

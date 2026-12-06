export interface AppConfig {
  port: number;
  host: string;
  databaseUrl: string;
  jwtSecret: string;
  otpProvider: "console" | "twilio";
  lookupProvider: "none" | "twilio" | "numverify";
  twilioAccountSid?: string;
  twilioAuthToken?: string;
  twilioFromNumber?: string;
  numverifyApiKey?: string;
  resendApiKey?: string;
  resendBaseUrl: string;
  emailFrom: string;
}

export function loadConfig(): AppConfig {
  const lookupProvider =
    process.env.LOOKUP_PROVIDER === "twilio"
      ? "twilio"
      : process.env.LOOKUP_PROVIDER === "numverify"
      ? "numverify"
      : "none";

  return {
    port: Number(process.env.PORT ?? 4000),
    host: process.env.HOST ?? "0.0.0.0",
    databaseUrl:
      process.env.DATABASE_URL ??
      "postgresql://truthcall:truthcall_dev_password@localhost:5432/truthcall",
    jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-in-production-32chars",
    otpProvider: process.env.OTP_PROVIDER === "twilio" ? "twilio" : "console",
    lookupProvider,
    twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
    twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
    twilioFromNumber: process.env.TWILIO_FROM_NUMBER,
    numverifyApiKey: process.env.NUMVERIFY_API_KEY,
    resendApiKey: process.env.RESEND_API_KEY,
    resendBaseUrl: (process.env.RESEND_BASE_URL ?? "https://api.resend.com").replace(/\/$/, ""),
    emailFrom: process.env.EMAIL_FROM ?? "TruthCall <onboarding@resend.dev>"
  };
}

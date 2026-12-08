export interface AppConfig {
  port: number;
  host: string;
  databaseUrl: string;
  jwtSecret: string;
  otpProvider: "console" | "sms_gateway";
  lookupProvider: "none" | "numverify";
  numverifyApiKey?: string;
  resendApiKey?: string;
  resendBaseUrl: string;
  emailFrom: string;
  firebaseWebApiKey?: string;
  smsGatewayUrl: string;
  smsGatewayUsername?: string;
  smsGatewayPassword?: string;
  smsGatewaySimNumber: number;
}

export function loadConfig(): AppConfig {
  const lookupProvider = process.env.LOOKUP_PROVIDER === "numverify" ? "numverify" : "none";
  const smsGatewayUsername = process.env.SMS_GATEWAY_USERNAME?.trim() || undefined;
  const smsGatewayPassword = process.env.SMS_GATEWAY_PASSWORD?.trim() || undefined;

  return {
    port: Number(process.env.PORT ?? 4000),
    host: process.env.HOST ?? "0.0.0.0",
    databaseUrl:
      process.env.DATABASE_URL ??
      "postgresql://truthcall:truthcall_dev_password@localhost:5432/truthcall",
    jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-in-production-32chars",
    otpProvider: smsGatewayUsername && smsGatewayPassword ? "sms_gateway" : "console",
    lookupProvider,
    numverifyApiKey: process.env.NUMVERIFY_API_KEY,
    resendApiKey: process.env.RESEND_API_KEY,
    resendBaseUrl: (process.env.RESEND_BASE_URL ?? "https://api.resend.com").replace(/\/$/, ""),
    emailFrom: process.env.EMAIL_FROM ?? "TruthCall <onboarding@resend.dev>",
    firebaseWebApiKey:
      process.env.FIREBASE_WEB_API_KEY ?? process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    smsGatewayUrl: (
      process.env.SMS_GATEWAY_URL ?? "https://api.sms-gate.app/3rdparty/v1/message"
    ).trim(),
    smsGatewayUsername,
    smsGatewayPassword,
    smsGatewaySimNumber: Number(process.env.SMS_GATEWAY_SIM_NUMBER ?? 2)
  };
}

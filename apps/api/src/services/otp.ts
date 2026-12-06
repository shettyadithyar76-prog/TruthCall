import type { AppConfig } from "../config.js";

export interface OtpProvider {
  sendOtp(phoneE164: string, code: string): Promise<void>;
}

export class ConsoleOtpProvider implements OtpProvider {
  async sendOtp(phoneE164: string, code: string): Promise<void> {
    console.log(`[TruthCall OTP] ${phoneE164} -> ${code}`);
  }
}

export class TwilioOtpProvider implements OtpProvider {
  constructor(
    private readonly accountSid: string,
    private readonly authToken: string,
    private readonly fromNumber: string
  ) {}

  async sendOtp(phoneE164: string, code: string): Promise<void> {
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`;
    const body = new URLSearchParams({
      To: phoneE164,
      From: this.fromNumber,
      Body: `Your TruthCall verification code is: ${code}`
    });

    const authHeader = Buffer.from(`${this.accountSid}:${this.authToken}`).toString("base64");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: body.toString(),
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Twilio OTP delivery failed (${response.status}): ${text}`);
    }
  }
}

export function createOtpProvider(config: AppConfig): OtpProvider {
  if (
    config.otpProvider === "twilio" &&
    config.twilioAccountSid &&
    config.twilioAuthToken &&
    config.twilioFromNumber
  ) {
    return new TwilioOtpProvider(
      config.twilioAccountSid,
      config.twilioAuthToken,
      config.twilioFromNumber
    );
  }
  return new ConsoleOtpProvider();
}

export interface EmailOtpProvider {
  sendEmailOtp(email: string, phoneE164: string, code: string): Promise<void>;
}

export class ConsoleEmailOtpProvider implements EmailOtpProvider {
  async sendEmailOtp(email: string, phoneE164: string, code: string): Promise<void> {
    console.log(`[TruthCall Email OTP] ${email} (${phoneE164}) -> ${code}`);
  }
}

export class ResendEmailOtpProvider implements EmailOtpProvider {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
    private readonly from: string
  ) {}

  async sendEmailOtp(email: string, phoneE164: string, code: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: this.from,
        to: [email],
        subject: `Your TruthCall verification code: ${code}`,
        text: `Your TruthCall verification code for ${phoneE164} is ${code}. It expires in 10 minutes.`
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Email OTP delivery failed (${response.status}): ${text}`);
    }
  }
}

export function createEmailOtpProvider(config: AppConfig): EmailOtpProvider {
  if (config.resendApiKey) {
    return new ResendEmailOtpProvider(config.resendApiKey, config.resendBaseUrl, config.emailFrom);
  }
  return new ConsoleEmailOtpProvider();
}

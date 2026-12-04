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
      body: body.toString()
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

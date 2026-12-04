export interface SmsAnalysisResult {
  riskScore: number;
  verdict: "safe" | "suspicious" | "spam";
  matchedSignals: string[];
}

const SMS_RULES: { label: string; weight: number; pattern: RegExp }[] = [
  { label: "Shortened or suspicious link", weight: 30, pattern: /\b(bit\.ly|tinyurl\.com|t\.co|rb\.gy|cutt\.ly|goo\.gl)\b/i },
  { label: "External URL in message", weight: 15, pattern: /https?:\/\/\S+/i },
  { label: "Urgent account/KYC suspension lure", weight: 30, pattern: /\b(suspended|blocked|verify immediately|kyc|account locked|unauthorized)\b/i },
  { label: "Prize, lottery, or free reward lure", weight: 30, pattern: /\b(won|winner|lottery|claim your prize|free gift|congratulations)\b/i },
  { label: "OTP or banking credential request", weight: 25, pattern: /\b(share otp|pin|cvv|bank account|wire transfer|urgent payment)\b/i },
  { label: "Crypto/investment guarantee", weight: 25, pattern: /\b(guaranteed return|double your|airdrop|wallet connect|seed phrase)\b/i }
];

/**
 * Heuristic on-device/web SMS spam analyzer.
 * Combines rule weights with an optional sender spam score (0-100).
 */
export function analyzeSmsSpam(message: string, senderSpamScore = 0): SmsAnalysisResult {
  const matchedSignals: string[] = [];
  let raw = Math.round(Math.max(0, Math.min(100, senderSpamScore)) * 0.5);

  if (senderSpamScore >= 70) {
    matchedSignals.push("High-risk community spam sender");
  }

  for (const rule of SMS_RULES) {
    if (rule.pattern.test(message)) {
      matchedSignals.push(rule.label);
      raw += rule.weight;
    }
  }

  const riskScore = Math.min(100, raw);
  const verdict: SmsAnalysisResult["verdict"] =
    riskScore >= 60 ? "spam" : riskScore >= 25 ? "suspicious" : "safe";

  return { riskScore, verdict, matchedSignals };
}

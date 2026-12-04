import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export type { CountryCode };

export interface NormalizedPhone {
  e164: string;
  country?: string;
  nationalNumber: string;
  internationalFormat: string;
}

/**
 * Normalizes an arbitrary phone string into strict E.164 format.
 * Returns null when the input cannot be parsed as a valid phone number.
 */
export function normalizePhoneNumber(
  input: string,
  defaultCountry?: CountryCode
): NormalizedPhone | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const parsed = parsePhoneNumberFromString(trimmed, defaultCountry);
  if (!parsed || !parsed.isValid()) {
    return null;
  }

  return {
    e164: parsed.number,
    country: parsed.country,
    nationalNumber: parsed.nationalNumber,
    internationalFormat: parsed.formatInternational()
  };
}

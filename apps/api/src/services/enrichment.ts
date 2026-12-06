import type { AppConfig } from "../config.js";

export interface EnrichmentResult {
  carrier?: string | null;
  lineType?: string | null;
  callerName?: string | null;
}

export interface LookupEnrichmentProvider {
  enrich(phoneE164: string): Promise<EnrichmentResult | null>;
}

export class NoopEnrichmentProvider implements LookupEnrichmentProvider {
  async enrich(): Promise<EnrichmentResult | null> {
    return null;
  }
}

export class NumverifyLookupProvider implements LookupEnrichmentProvider {
  constructor(private readonly apiKey: string) {}

  async enrich(phoneE164: string): Promise<EnrichmentResult | null> {
    try {
      const url = `https://apilayer.net/api/validate?access_key=${encodeURIComponent(this.apiKey)}&number=${encodeURIComponent(phoneE164)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        valid?: boolean;
        carrier?: string;
        line_type?: string;
      };
      if (!data.valid) return null;
      return {
        carrier: data.carrier || null,
        lineType: data.line_type || null
      };
    } catch {
      return null;
    }
  }
}

export function createEnrichmentProvider(config: AppConfig): LookupEnrichmentProvider {
  if (config.lookupProvider === "numverify" && config.numverifyApiKey) {
    return new NumverifyLookupProvider(config.numverifyApiKey);
  }
  return new NoopEnrichmentProvider();
}

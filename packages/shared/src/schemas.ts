import { z } from "zod";

export const SpamCategorySchema = z.enum([
  "telemarketer",
  "scam",
  "robocall",
  "phishing",
  "debt_collector",
  "harassment",
  "other"
]);
export type SpamCategory = z.infer<typeof SpamCategorySchema>;

export const LookupResponseSchema = z.object({
  e164: z.string(),
  country: z.string().nullable(),
  unlisted: z.boolean(),
  displayName: z.string().nullable(),
  isVerified: z.boolean(),
  isBusiness: z.boolean(),
  businessCategory: z.string().nullable(),
  carrier: z.string().nullable().optional(),
  lineType: z.string().nullable().optional(),
  spamScore: z.number().min(0).max(100),
  reportCount: z.number().int().min(0),
  topCategory: SpamCategorySchema.nullable(),
  lastReportedAt: z.string().nullable()
});
export type LookupResponse = z.infer<typeof LookupResponseSchema>;

export const BatchLookupRequestSchema = z.object({
  numbers: z.array(z.string().min(4).max(32)).min(1).max(50),
  country: z.string().length(2).optional()
});
export type BatchLookupRequest = z.infer<typeof BatchLookupRequestSchema>;

export const BatchLookupResponseSchema = z.object({
  results: z.record(z.string(), LookupResponseSchema)
});
export type BatchLookupResponse = z.infer<typeof BatchLookupResponseSchema>;

export const RequestOtpSchema = z.object({
  phone: z.string().min(4).max(32),
  defaultCountry: z.string().length(2).optional()
});

export const RequestEmailOtpSchema = z.object({
  email: z.string().email(),
  phone: z.string().min(4).max(32),
  defaultCountry: z.string().length(2).optional()
});

export const VerifyOtpSchema = z.object({
  phone: z.string().min(4).max(32),
  defaultCountry: z.string().length(2).optional(),
  code: z.string().regex(/^\d{6}$/, "OTP code must be 6 digits")
});

export const CreateReportSchema = z.object({
  phone: z.string().min(4).max(32),
  defaultCountry: z.string().length(2).optional(),
  category: SpamCategorySchema,
  comment: z.string().max(280).optional()
});

export const UpdateProfileSchema = z.object({
  displayName: z.string().min(1).max(80),
  isBusiness: z.boolean().default(false),
  businessCategory: z.string().max(60).nullable().optional(),
  phone: z.string().min(4).max(32).optional(),
  defaultCountry: z.string().length(2).optional()
});

export const SuggestNameSchema = z.object({
  phone: z.string().min(4).max(32),
  defaultCountry: z.string().length(2).optional(),
  displayName: z.string().min(1).max(80),
  isBusiness: z.boolean().default(false),
  businessCategory: z.string().max(60).nullable().optional()
});

export const BlocklistEntrySchema = z.object({
  phone: z.string().min(4).max(32),
  defaultCountry: z.string().length(2).optional(),
  label: z.string().max(80).optional()
});

export const CreateApiKeySchema = z.object({
  name: z.string().min(1).max(60)
});

export const WebhookEventSchema = z.enum(["spam.threshold_reached", "report.created"]);
export type WebhookEvent = z.infer<typeof WebhookEventSchema>;

export const CreateWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(WebhookEventSchema).min(1)
});

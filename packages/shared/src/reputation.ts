import type { SpamCategory } from "./schemas.js";

export interface WeightedReportInput {
  weight: number;
  category: SpamCategory;
  createdAt: Date;
}

export interface ReputationSummary {
  spamScore: number;
  reportCount: number;
  topCategory: SpamCategory | null;
  lastReportedAt: Date | null;
}

const DEFAULT_HALF_LIFE_DAYS = 30;
const BASE_POINTS_PER_UNIT_WEIGHT = 18;

/**
 * Computes a bounded 0-100 spam score using reporter trust weights and
 * exponential time-decay so stale reports fade naturally.
 */
export function computeSpamReputation(
  reports: WeightedReportInput[],
  now: Date = new Date(),
  halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS
): ReputationSummary {
  if (reports.length === 0) {
    return {
      spamScore: 0,
      reportCount: 0,
      topCategory: null,
      lastReportedAt: null
    };
  }

  const lambda = Math.LN2 / halfLifeDays;
  const categoryWeights = new Map<SpamCategory, number>();
  let rawScore = 0;
  let lastReportedAt: Date | null = null;

  for (const report of reports) {
    const ageDays = Math.max(0, (now.getTime() - report.createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const decayedWeight = Math.max(0, report.weight) * Math.exp(-lambda * ageDays);

    rawScore += decayedWeight * BASE_POINTS_PER_UNIT_WEIGHT;
    categoryWeights.set(report.category, (categoryWeights.get(report.category) ?? 0) + decayedWeight);

    if (!lastReportedAt || report.createdAt > lastReportedAt) {
      lastReportedAt = report.createdAt;
    }
  }

  let topCategory: SpamCategory | null = null;
  let maxCategoryWeight = -1;
  for (const [category, total] of categoryWeights.entries()) {
    if (total > maxCategoryWeight) {
      maxCategoryWeight = total;
      topCategory = category;
    }
  }

  return {
    spamScore: Math.min(100, Math.round(rawScore)),
    reportCount: reports.length,
    topCategory,
    lastReportedAt
  };
}

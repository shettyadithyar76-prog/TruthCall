import * as SQLite from "expo-sqlite";

export interface OfflineSpamRecord {
  phoneE164: string;
  spamScore: number;
  topCategory: string | null;
}

export interface SmsFilterRule {
  id: number;
  pattern: string;
  isRegex: boolean;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getOfflineDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync("truthcall_offline.db");
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS offline_spam (
          phone_e164 TEXT PRIMARY KEY,
          spam_score INTEGER NOT NULL,
          top_category TEXT
        );
        CREATE TABLE IF NOT EXISTS sms_rules (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          pattern TEXT NOT NULL,
          is_regex INTEGER NOT NULL DEFAULT 0
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function upsertOfflineSpamBatch(items: OfflineSpamRecord[]): Promise<void> {
  const db = await getOfflineDb();
  await db.withTransactionAsync(async () => {
    for (const item of items) {
      await db.runAsync(
        "INSERT OR REPLACE INTO offline_spam (phone_e164, spam_score, top_category) VALUES (?, ?, ?)",
        [item.phoneE164, item.spamScore, item.topCategory]
      );
    }
  });
}

export async function listOfflineSpam(): Promise<OfflineSpamRecord[]> {
  const db = await getOfflineDb();
  return db.getAllAsync<OfflineSpamRecord>(
    "SELECT phone_e164 AS phoneE164, spam_score AS spamScore, top_category AS topCategory FROM offline_spam ORDER BY spam_score DESC LIMIT 200"
  );
}

export async function addSmsRule(pattern: string, isRegex = false): Promise<void> {
  const db = await getOfflineDb();
  await db.runAsync("INSERT INTO sms_rules (pattern, is_regex) VALUES (?, ?)", [
    pattern,
    isRegex ? 1 : 0
  ]);
}

export async function listSmsRules(): Promise<SmsFilterRule[]> {
  const db = await getOfflineDb();
  const rows = await db.getAllAsync<{ id: number; pattern: string; is_regex: number }>(
    "SELECT id, pattern, is_regex FROM sms_rules ORDER BY id DESC"
  );
  return rows.map((r) => ({ id: r.id, pattern: r.pattern, isRegex: r.is_regex === 1 }));
}

export function matchesSmsSpamRule(messageBody: string, rules: SmsFilterRule[]): boolean {
  const lower = messageBody.toLowerCase();
  for (const rule of rules) {
    if (rule.isRegex) {
      try {
        if (new RegExp(rule.pattern, "i").test(messageBody)) return true;
      } catch {
        continue;
      }
    } else if (lower.includes(rule.pattern.toLowerCase())) {
      return true;
    }
  }
  return false;
}

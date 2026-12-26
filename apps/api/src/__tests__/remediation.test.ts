import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizePhoneNumber } from "@truthcall/shared";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../../../../");
const require = createRequire(import.meta.url);

interface MockRow {
  phone_e164: string;
  spam_score: number;
  top_category: string | null;
}

const mockState = vi.hoisted(() => {
  const rows = new Map<string, MockRow>();
  const syncNativeBlocklist = vi.fn<(numbers: string[]) => Promise<void>>(async () => {});
  const state = {
    inTransaction: false,
    failNextOpen: false
  };
  const createSqliteMock = () => {
    const mockDb = {
      execAsync: vi.fn(async () => {}),
      withTransactionAsync: vi.fn(async (fn: () => Promise<void>) => {
        if (state.inTransaction) {
          throw new Error("cannot start a transaction within a transaction");
        }
        state.inTransaction = true;
        try {
          await fn();
        } finally {
          state.inTransaction = false;
        }
      }),
      runAsync: vi.fn(async (sql: string, params: unknown[] = []) => {
        await Promise.resolve();
        if (/INSERT\s+OR\s+REPLACE\s+INTO\s+offline_spam/i.test(sql)) {
          const [phone_e164, spam_score, top_category] = params as [string, number, string | null];
          rows.set(phone_e164, { phone_e164, spam_score, top_category });
        }
      }),
      getAllAsync: vi.fn(async (sql: string) => {
        if (/SELECT\s+phone_e164\s+FROM\s+offline_spam\s+WHERE\s+spam_score\s*>\s*0/i.test(sql)) {
          return Array.from(rows.values())
            .filter((r) => r.spam_score > 0)
            .map((r) => ({ phone_e164: r.phone_e164 }));
        }
        if (/FROM\s+offline_spam/i.test(sql)) {
          return Array.from(rows.values())
            .sort((a, b) => b.spam_score - a.spam_score)
            .slice(0, 200)
            .map((r) => ({
              phoneE164: r.phone_e164,
              spamScore: r.spam_score,
              topCategory: r.top_category
            }));
        }
        return [];
      })
    };
    return {
      openDatabaseAsync: vi.fn(async () => {
        if (state.failNextOpen) {
          state.failNextOpen = false;
          throw new Error("transient sqlite open failure");
        }
        return mockDb;
      })
    };
  };
  return { rows, syncNativeBlocklist, state, createSqliteMock };
});

vi.mock("expo-sqlite", () => mockState.createSqliteMock());
vi.mock("../../../mobile/node_modules/expo-sqlite/build/index.js", () => mockState.createSqliteMock());

vi.mock("../../../mobile/src/services/deviceHistory.ts", () => ({
  syncNativeBlocklist: mockState.syncNativeBlocklist
}));

describe("TruthCall M1–M7 remediation regression tests", () => {
  beforeEach(() => {
    vi.resetModules();
    mockState.rows.clear();
    mockState.syncNativeBlocklist.mockClear();
    mockState.state.inTransaction = false;
    mockState.state.failNextOpen = false;
  });

  it("R1: getOfflineDb initializes without deadlock and syncs existing positive spam rows to native blocklist", async () => {
    mockState.rows.set("+14155550101", {
      phone_e164: "+14155550101",
      spam_score: 85,
      top_category: "scam"
    });
    mockState.rows.set("+14155550102", {
      phone_e164: "+14155550102",
      spam_score: 0,
      top_category: null
    });

    const offlineDb = await import("../../../mobile/src/services/offlineDb.ts");
    const db = await offlineDb.getOfflineDb();

    expect(db).toBeDefined();
    expect(mockState.syncNativeBlocklist).toHaveBeenCalledTimes(1);
    expect(mockState.syncNativeBlocklist).toHaveBeenCalledWith(["+14155550101"]);
  });

  it("R1: upsertOfflineSpamBatch normalizes keys and syncs >200 entries without LIMIT 200 truncation", async () => {
    const offlineDb = await import("../../../mobile/src/services/offlineDb.ts");
    await offlineDb.getOfflineDb();
    mockState.syncNativeBlocklist.mockClear();

    const batch = [
      { phoneE164: "+1 (415) 858-6273", spamScore: 95, topCategory: "scam" },
      { phoneE164: " +91 98765 43210 ", spamScore: 90, topCategory: "fraud" },
      ...Array.from({ length: 215 }, (_, idx) => ({
        phoneE164: `+1415555${String(idx).padStart(4, "0")}`,
        spamScore: 50 + (idx % 40),
        topCategory: "telemarketing"
      }))
    ];

    await offlineDb.upsertOfflineSpamBatch(batch);

    expect(mockState.syncNativeBlocklist).toHaveBeenCalledTimes(1);
    const synced = mockState.syncNativeBlocklist.mock.calls[0]?.[0] ?? [];
    expect(synced.length).toBe(217);
    expect(synced).toContain("+14158586273");
    expect(synced).toContain("+919876543210");
  });

  it("R1: concurrent upsertOfflineSpamBatch calls serialize transactions and getOfflineDb recovers after init failure", async () => {
    const offlineDb = await import("../../../mobile/src/services/offlineDb.ts");

    mockState.state.failNextOpen = true;
    await expect(offlineDb.getOfflineDb()).rejects.toThrow("transient sqlite open failure");

    // Subsequent call must retry and succeed (dbPromise was cleared on failure)
    const db = await offlineDb.getOfflineDb();
    expect(db).toBeDefined();
    mockState.syncNativeBlocklist.mockClear();

    await Promise.all([
      offlineDb.upsertOfflineSpamBatch([
        { phoneE164: "+14155550201", spamScore: 80, topCategory: "scam" },
        { phoneE164: "+14155550202", spamScore: 85, topCategory: "fraud" }
      ]),
      offlineDb.upsertOfflineSpamBatch([
        { phoneE164: "+14155550203", spamScore: 90, topCategory: "telemarketing" },
        { phoneE164: "+14155550204", spamScore: 95, topCategory: "scam" }
      ])
    ]);

    expect(mockState.syncNativeBlocklist).toHaveBeenCalledTimes(2);
    const finalSynced = mockState.syncNativeBlocklist.mock.calls[1]?.[0] ?? [];
    expect(finalSynced).toEqual(
      expect.arrayContaining(["+14155550201", "+14155550202", "+14155550203", "+14155550204"])
    );
  });

  it("R1: normalizePhoneNumber handles E.164, formatted, and national numbers while Android native contract is preserved", () => {
    expect(normalizePhoneNumber("+14158586273")?.e164).toBe("+14158586273");
    expect(normalizePhoneNumber("+1 (415) 858-6273")?.e164).toBe("+14158586273");
    expect(normalizePhoneNumber("(415) 858-6273", "US")?.e164).toBe("+14158586273");
    expect(normalizePhoneNumber("09876543210", "IN")?.e164).toBe("+919876543210");
    expect(normalizePhoneNumber("12345", "US")).toBeNull();

    const screeningKt = readFileSync(
      resolve(repoRoot, "apps/mobile/native/android/TruthCallScreeningService.kt"),
      "utf8"
    );
    expect(screeningKt).toContain("package org.truthcall.app");
    expect(screeningKt).toContain("class TruthCallScreeningService : CallScreeningService()");
    expect(screeningKt).toContain('const val PREFS_NAME = "truthcall_blocklist"');
    expect(screeningKt).toContain("CallResponse.Builder()");
    expect(screeningKt).toContain(".setDisallowCall(isBlocked)");
    expect(screeningKt).toContain(".setRejectCall(isBlocked)");
    expect(screeningKt).toContain(".setSkipCallLog(false)");
    expect(screeningKt).toContain(".setSkipNotification(isBlocked)");
    expect(screeningKt).toContain("fun normalizePhoneKey(");
    expect(screeningKt).toContain("fun matchBlockedNumber(");
    expect(screeningKt).toContain("offline_spam");

    const deviceModuleKt = readFileSync(
      resolve(repoRoot, "apps/mobile/native/android/TruthCallDeviceModule.kt"),
      "utf8"
    );
    expect(deviceModuleKt).toContain("fun syncBlocklist(");
    expect(deviceModuleKt).toContain("fun setBlockedNumber(");
    expect(deviceModuleKt).toContain("TruthCallScreeningService.PREFS_NAME");
    expect(deviceModuleKt).toContain("TruthCallScreeningService.normalizePhoneKey(");
    expect(deviceModuleKt).toContain("editor.commit()");
  });

  it("R5: Drizzle migration artifacts cover all 8 schema tables and migrate.ts resolves ../drizzle via import.meta.url", () => {
    const drizzleDir = resolve(repoRoot, "packages/db/drizzle");
    const journalPath = resolve(drizzleDir, "meta/_journal.json");
    expect(existsSync(journalPath)).toBe(true);

    const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
      entries: Array<{ tag: string }>;
    };
    expect(journal.entries.length).toBeGreaterThanOrEqual(1);

    const sqlFiles = readdirSync(drizzleDir).filter((f) => f.endsWith(".sql"));
    expect(sqlFiles.length).toBeGreaterThanOrEqual(1);
    for (const entry of journal.entries) {
      expect(sqlFiles).toContain(`${entry.tag}.sql`);
    }

    const sqlContent = sqlFiles.map((f) => readFileSync(resolve(drizzleDir, f), "utf8")).join("\n");
    const expectedTables = [
      "users",
      "otp_challenges",
      "phone_profiles",
      "spam_reports",
      "spam_aggregates",
      "personal_blocklists",
      "api_keys",
      "webhooks"
    ];
    for (const table of expectedTables) {
      expect(sqlContent).toMatch(new RegExp(`CREATE TABLE "${table}"`, "i"));
    }

    const migrateSrc = readFileSync(resolve(repoRoot, "packages/db/src/migrate.ts"), "utf8");
    expect(migrateSrc).toContain("import.meta.url");
    expect(migrateSrc).toContain("../drizzle");
  });

  it("R2/R3/R4/R6/R7: Black-box repository contract checks pass", () => {
    // R2: withCallerId exports plugin function & iOS scaffold status is consistently documented
    const withCallerId = require(resolve(repoRoot, "apps/mobile/plugins/withCallerId.js"));
    expect(typeof withCallerId).toBe("function");
    const readme = readFileSync(resolve(repoRoot, "README.md"), "utf8");
    const swiftHandler = readFileSync(
      resolve(repoRoot, "apps/mobile/native/ios/TruthCallDirectoryHandler.swift"),
      "utf8"
    );
    const profileTsx = readFileSync(
      resolve(repoRoot, "apps/mobile/src/app/(tabs)/profile.tsx"),
      "utf8"
    );
    expect(readme).toMatch(/scaffold/i);
    expect(swiftHandler).toMatch(/scaffold|not yet wired/i);
    expect(profileTsx).toMatch(/not yet enabled|scaffold/i);

    // R3: Web marketing/FAQ docs reflect Android SMS Gateway & Postgres-only infra (no Twilio or Redis)
    const homePage = readFileSync(resolve(repoRoot, "apps/web/src/app/page.tsx"), "utf8");
    const homeLight = readFileSync(resolve(repoRoot, "apps/web/src/components/HomeLight.tsx"), "utf8");
    expect(homePage).not.toMatch(/Twilio|Redis/i);
    expect(homeLight).not.toMatch(/Twilio|Redis/i);
    expect(homePage).toContain("sms-gate.app");

    // R4: Single source of truth for web color system (no legacy Trust Blue / dark-blue hardcodes)
    const designMd = readFileSync(resolve(repoRoot, "apps/web/DESIGN.md"), "utf8");
    const globalsCss = readFileSync(resolve(repoRoot, "apps/web/src/app/globals.css"), "utf8");
    const headerAccount = readFileSync(
      resolve(repoRoot, "apps/web/src/components/HeaderAccount.tsx"),
      "utf8"
    );
    const dashboardPage = readFileSync(
      resolve(repoRoot, "apps/web/src/app/dashboard/page.tsx"),
      "utf8"
    );
    expect(globalsCss).toContain("--tc-accent");
    expect(globalsCss).toContain("--tc-spam");
    expect(globalsCss).toContain("--tc-safe");
    const forbiddenHex = /0087FF|0070D6|0d253d|38bdf8/i;
    for (const content of [designMd, globalsCss, headerAccount, dashboardPage]) {
      expect(content).not.toMatch(forbiddenHex);
    }

    // R6: release.yml build-android uses hoisted install, expo/bin/cli prebuild, assembleRelease, and root APK path
    const releaseYml = readFileSync(resolve(repoRoot, ".github/workflows/release.yml"), "utf8");
    expect(releaseYml).toContain("--config.node-linker=hoisted");
    expect(releaseYml).toContain("gradle/actions/setup-gradle@v4");
    expect(releaseYml).toContain("node ../../node_modules/expo/bin/cli prebuild --platform android");
    expect(releaseYml).toContain("./gradlew assembleRelease --no-daemon");
    expect(releaseYml).toContain("../../../truthcall-android.apk");

    // R7: Mobile tabs layout has no forced auth redirect or 1500ms SecureStore gate
    const mobileTabsLayout = readFileSync(
      resolve(repoRoot, "apps/mobile/src/app/(tabs)/_layout.tsx"),
      "utf8"
    );
    expect(mobileTabsLayout).not.toContain('router.replace("/(tabs)/profile")');
    expect(mobileTabsLayout).not.toContain("1500");
    expect(mobileTabsLayout).toContain("<DrawerMenu");
    expect(mobileTabsLayout).toContain("<HeaderSignInButton");
  });
});

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PCOSCompanionDatabase,
  ensureBaseRecords,
} from "@/lib/db/schema";
import {
  saveProfile,
  saveSettings,
  upsertPeriod,
} from "@/lib/db/repositories";
import {
  exportBackup,
  parseAndValidateBackup,
  permanentlyDeleteAllData,
  restoreBackupAtomically,
} from "@/lib/db/backup";

describe("IndexedDB persistence, backup, restore, and wipe", () => {
  let testDb: PCOSCompanionDatabase;

  beforeEach(async () => {
    testDb = new PCOSCompanionDatabase(`test-pcos-${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it("initializes default profile and settings and persists updates", async () => {
    const { profile, settings } = await ensureBaseRecords(testDb);
    expect(profile.onboardingCompleted).toBe(false);
    expect(settings.showCyclePredictions).toBe(true);

    const updated = await saveProfile(
      { displayName: "Maya", onboardingCompleted: true },
      testDb
    );
    expect(updated.displayName).toBe("Maya");
    expect(updated.onboardingCompleted).toBe(true);

    const reloaded = await testDb.profile.get(profile.id);
    expect(reloaded?.displayName).toBe("Maya");
  });

  it("exports, validates, restores atomically, and wipes permanently", async () => {
    await ensureBaseRecords(testDb);
    await saveProfile({ displayName: "Nora", onboardingCompleted: true }, testDb);
    await saveSettings({ showCyclePredictions: false }, testDb);
    await upsertPeriod({ startDate: "2026-03-01", endDate: "2026-03-05" }, undefined, testDb);

    const backup = await exportBackup({ includeAttachments: false }, testDb);
    const json = JSON.stringify(backup);
    const parsed = parseAndValidateBackup(json);
    expect(parsed.counts.periods).toBe(1);

    await permanentlyDeleteAllData(testDb);
    expect(await testDb.periods.count()).toBe(0);

    await restoreBackupAtomically(parsed, testDb);
    expect(await testDb.periods.count()).toBe(1);
    const restoredSettings = await testDb.settings.toArray();
    expect(restoredSettings[0]?.showCyclePredictions).toBe(false);
  });

  it("rejects malformed backup JSON without corrupting existing data", async () => {
    await ensureBaseRecords(testDb);
    await upsertPeriod({ startDate: "2026-04-01" }, undefined, testDb);

    expect(() => parseAndValidateBackup("{bad json")).toThrow();
    expect(() => parseAndValidateBackup(JSON.stringify({ app: "wrong" }))).toThrow();
    expect(await testDb.periods.count()).toBe(1);
  });
});

import { describe, expect, it } from "vitest";
import type { TestResult } from "@/types/typing";
import {
  addEntry,
  HISTORY_STORAGE_KEY,
  loadHistory,
  MAX_HISTORY_ENTRIES,
  persistHistory,
  removeEntry,
  type KeyValueStorage,
} from "./storage";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function validEntry(overrides: Partial<TestResult> = {}): TestResult {
  return {
    id: `id-${Math.random().toString(36).slice(2)}`,
    date: "2026-12-22T10:00:00.000Z",
    mode: 30,
    wpm: 72,
    rawWpm: 78,
    accuracy: 96.4,
    correct: 140,
    incorrect: 6,
    durationSec: 30,
    ...overrides,
  };
}

describe("loadHistory", () => {
  it("returns an empty list when storage is unavailable", () => {
    expect(loadHistory(null)).toEqual([]);
  });

  it("returns an empty list when nothing was stored yet", () => {
    expect(loadHistory(memoryStorage())).toEqual([]);
  });

  it("returns an empty list for corrupted JSON instead of throwing", () => {
    const storage = memoryStorage({ [HISTORY_STORAGE_KEY]: "{not json!!" });
    expect(loadHistory(storage)).toEqual([]);
  });

  it("returns an empty list when the stored value is not an array", () => {
    expect(
      loadHistory(memoryStorage({ [HISTORY_STORAGE_KEY]: '{"wpm":1}' })),
    ).toEqual([]);
    expect(
      loadHistory(memoryStorage({ [HISTORY_STORAGE_KEY]: "42" })),
    ).toEqual([]);
  });

  it("drops malformed entries and keeps valid ones", () => {
    const storage = memoryStorage({
      [HISTORY_STORAGE_KEY]: JSON.stringify([
        validEntry({ id: "good" }),
        null,
        "garbage",
        validEntry({ id: "also-good", mode: 120 as const }),
        validEntry({ id: "bad-mode", mode: 45 as unknown as 15 }),
        validEntry({ id: "bad-wpm", wpm: Number.NaN }),
        validEntry({ id: "bad-accuracy", accuracy: 150 }),
        validEntry({ id: "bad-date", date: "not-a-date" }),
      ]),
    });

    const loaded = loadHistory(storage);
    expect(loaded.map((entry) => entry.id)).toEqual(["good", "also-good"]);
  });

  it("caps the loaded list at 10 entries", () => {
    const entries = Array.from({ length: 15 }, (_, i) =>
      validEntry({ id: `entry-${i}` }),
    );
    const storage = memoryStorage({
      [HISTORY_STORAGE_KEY]: JSON.stringify(entries),
    });

    const loaded = loadHistory(storage);
    expect(loaded).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(loaded[0]?.id).toBe("entry-0");
  });

  it("returns an empty list when storage access throws", () => {
    const throwing: KeyValueStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {},
    };
    expect(loadHistory(throwing)).toEqual([]);
  });
});

describe("persistHistory", () => {
  it("round-trips entries through storage", () => {
    const storage = memoryStorage();
    const entries = [validEntry({ id: "a" }), validEntry({ id: "b" })];

    persistHistory(entries, storage);
    expect(loadHistory(storage)).toEqual(entries);
  });

  it("caps what it writes at 10 entries", () => {
    const storage = memoryStorage();
    const entries = Array.from({ length: 14 }, (_, i) =>
      validEntry({ id: `entry-${i}` }),
    );

    persistHistory(entries, storage);
    expect(loadHistory(storage)).toHaveLength(MAX_HISTORY_ENTRIES);
  });

  it("never throws when writing fails (quota / privacy mode)", () => {
    const failing: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(() => persistHistory([validEntry()], failing)).not.toThrow();
  });

  it("does nothing without storage", () => {
    expect(() => persistHistory([validEntry()], null)).not.toThrow();
  });
});

describe("addEntry / removeEntry", () => {
  it("prepends the newest entry first", () => {
    const first = validEntry({ id: "first" });
    const second = validEntry({ id: "second" });

    expect(addEntry([first], second).map((e) => e.id)).toEqual([
      "second",
      "first",
    ]);
  });

  it("keeps only the latest 10 entries", () => {
    let entries: TestResult[] = [];
    for (let i = 0; i < 13; i += 1) {
      entries = addEntry(entries, validEntry({ id: `entry-${i}` }));
    }

    expect(entries).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(entries[0]?.id).toBe("entry-12");
    expect(entries.at(-1)?.id).toBe("entry-3");
  });

  it("does not duplicate an entry with the same id", () => {
    const entry = validEntry({ id: "same" });
    const once = addEntry([], entry);
    const twice = addEntry(once, entry);

    expect(twice).toHaveLength(1);
  });

  it("removes a single entry by id", () => {
    const entries = [
      validEntry({ id: "a" }),
      validEntry({ id: "b" }),
      validEntry({ id: "c" }),
    ];

    expect(removeEntry(entries, "b").map((e) => e.id)).toEqual(["a", "c"]);
    expect(removeEntry(entries, "missing")).toHaveLength(3);
  });
});

import type { TestResult } from "@/types/typing";

export const HISTORY_STORAGE_KEY = "typespeed.history.v1";
export const MAX_HISTORY_ENTRIES = 10;

/** The slice of the Web Storage API we depend on (injectable for tests). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Returns localStorage when available, null otherwise (SSR, locked-down browsers). */
export function getDefaultStorage(): KeyValueStorage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    // Accessing localStorage can throw (e.g. blocked cookies / privacy mode).
    return null;
  }
}

/** Stable unique id for a result, with a fallback for non-secure contexts. */
export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Shape guard for entries read back from LocalStorage. */
function isValidResult(value: unknown): value is TestResult {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;

  if (typeof entry.id !== "string" || entry.id.length === 0) return false;
  if (typeof entry.date !== "string" || Number.isNaN(Date.parse(entry.date))) {
    return false;
  }
  if (
    entry.mode !== 15 &&
    entry.mode !== 30 &&
    entry.mode !== 60 &&
    entry.mode !== 120
  ) {
    return false;
  }
  if (
    !isFiniteNumber(entry.wpm) ||
    !isFiniteNumber(entry.rawWpm) ||
    !isFiniteNumber(entry.correct) ||
    !isFiniteNumber(entry.incorrect) ||
    !isFiniteNumber(entry.durationSec)
  ) {
    return false;
  }
  if (
    entry.wpm < 0 ||
    entry.correct < 0 ||
    entry.incorrect < 0 ||
    entry.durationSec < 0
  ) {
    return false;
  }
  if (!isFiniteNumber(entry.accuracy) || entry.accuracy < 0 || entry.accuracy > 100) {
    return false;
  }

  return true;
}

/**
 * Reads history from storage. Any problem — missing storage, missing key,
 * corrupted JSON, wrong shapes — degrades to an empty list, never a crash.
 */
export function loadHistory(
  storage: KeyValueStorage | null = getDefaultStorage(),
): TestResult[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidResult).slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

/** Writes history to storage, swallowing quota / privacy errors. */
export function persistHistory(
  entries: TestResult[],
  storage: KeyValueStorage | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)),
    );
  } catch {
    // Quota exceeded or storage disabled — history is best-effort.
  }
}

/** Prepends a result, drops duplicates by id, and caps the list. */
export function addEntry(
  entries: TestResult[],
  entry: TestResult,
): TestResult[] {
  return [entry, ...entries.filter((existing) => existing.id !== entry.id)].slice(
    0,
    MAX_HISTORY_ENTRIES,
  );
}

export function removeEntry(entries: TestResult[], id: string): TestResult[] {
  return entries.filter((entry) => entry.id !== id);
}

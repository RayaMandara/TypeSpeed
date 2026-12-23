import { useCallback, useEffect, useState } from "react";
import {
  addEntry,
  loadHistory,
  persistHistory,
  removeEntry,
} from "@/lib/storage";
import type { TestResult } from "@/types/typing";

export interface UseTypingHistoryResult {
  entries: TestResult[];
  /** Adds a completed test (newest first) and persists the list. */
  add: (entry: TestResult) => void;
  /** Deletes one record by id and persists the list. */
  remove: (id: string) => void;
}

/**
 * Keeps the latest 10 completed tests in LocalStorage. Corrupted or missing
 * data is handled inside `loadHistory` (it degrades to an empty list).
 */
export function useTypingHistory(): UseTypingHistoryResult {
  const [entries, setEntries] = useState<TestResult[]>(() => loadHistory());

  const add = useCallback((entry: TestResult) => {
    setEntries((previous) => addEntry(previous, entry));
  }, []);

  const remove = useCallback((id: string) => {
    setEntries((previous) => removeEntry(previous, id));
  }, []);

  useEffect(() => {
    persistHistory(entries);
  }, [entries]);

  return { entries, add, remove };
}

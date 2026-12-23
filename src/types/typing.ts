export type TestMode = 15 | 30 | 60 | 120;

export const TEST_MODES: readonly TestMode[] = [15, 30, 60, 120];

export type TestLanguage = "en" | "id";

export const TEST_LANGUAGES: readonly TestLanguage[] = ["en", "id"];

export type TestStatus = "idle" | "running" | "finished";

export interface LiveStats {
  /** Net WPM: only correctly typed characters count. */
  wpm: number;
  /** Raw WPM: every typed character counts, correct or not. */
  rawWpm: number;
  /** 0–100, one decimal place of precision. */
  accuracy: number;
  correct: number;
  incorrect: number;
  /** Whole seconds left, rounded up, clamped to 0. */
  remainingSeconds: number;
  /** 0–100, precise (not rounded) — used by the progress line. */
  progressPercent: number;
}

export interface TestResult {
  id: string;
  /** ISO timestamp of completion. */
  date: string;
  mode: TestMode;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correct: number;
  incorrect: number;
  /** Actual elapsed test time in seconds (one decimal place). */
  durationSec: number;
}

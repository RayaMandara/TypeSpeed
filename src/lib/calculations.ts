export const CHARS_PER_WORD = 5;
export const MS_PER_MINUTE = 60_000;

export interface CharCounts {
  correct: number;
  incorrect: number;
}

/**
 * Compares a typed input against the passage position by position.
 * Only characters that exist in both strings are counted; any input that
 * somehow exceeds the passage length is ignored (defensive — the state
 * machine caps input before it gets here).
 */
export function countChars(passage: string, input: string): CharCounts {
  let correct = 0;
  let incorrect = 0;
  const length = Math.min(input.length, passage.length);

  for (let i = 0; i < length; i += 1) {
    if (input[i] === passage[i]) {
      correct += 1;
    } else {
      incorrect += 1;
    }
  }

  return { correct, incorrect };
}

/** Words-per-minute for a given amount of characters over an elapsed time. */
export function calcWpm(charCount: number, elapsedMs: number): number {
  if (charCount <= 0 || elapsedMs <= 0) return 0;
  const minutes = elapsedMs / MS_PER_MINUTE;
  return charCount / CHARS_PER_WORD / minutes;
}

/** Accuracy as a 0–100 percentage. Zero keystrokes → 0 (no division by zero). */
export function calcAccuracy(correct: number, incorrect: number): number {
  const total = correct + incorrect;
  if (total <= 0) return 0;
  return (correct / total) * 100;
}

/** Whole seconds left on the clock, rounded up and never below 0. */
export function calcRemainingSeconds(
  modeSeconds: number,
  elapsedMs: number,
): number {
  const remainingMs = modeSeconds * 1000 - elapsedMs;
  if (remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / 1000);
}

/** Fraction of the test duration consumed so far, 0–100. */
export function calcProgressPercent(
  modeSeconds: number,
  elapsedMs: number,
): number {
  if (modeSeconds <= 0 || elapsedMs <= 0) return 0;
  const percent = (elapsedMs / (modeSeconds * 1000)) * 100;
  return Math.min(100, Math.max(0, percent));
}

/** Display rounding: whole numbers for WPM. */
export function roundWpm(value: number): number {
  return Math.round(value);
}

/** Display rounding: one decimal place for accuracy. */
export function roundAccuracy(value: number): number {
  return Math.round(value * 10) / 10;
}
